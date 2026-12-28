// Inselherz: kleiner Spielserver für zwei (oder mehr) Laptops im selben WLAN.
// Liefert das Spiel aus, verbindet die Spieler und speichert die Welt auf der Festplatte.
package main

import (
	"bufio"
	"crypto/sha1"
	"embed"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

//go:embed web
var webFS embed.FS

// ---------- Spielstand ----------
type store struct {
	sync.Mutex
	docs  map[string]json.RawMessage
	file  string
	dirty bool
}

func saveDir() string {
	if d := os.Getenv("INSELHERZ_DIR"); d != "" {
		_ = os.MkdirAll(d, 0o755)
		return d
	}
	var cands []string
	if e, err := os.Executable(); err == nil {
		cands = append(cands, filepath.Join(filepath.Dir(e), "Spielstand"))
	}
	if h, err := os.UserHomeDir(); err == nil {
		cands = append(cands, filepath.Join(h, "Inselherz-Spielstand"))
	}
	for _, d := range cands {
		if os.MkdirAll(d, 0o755) != nil {
			continue
		}
		t := filepath.Join(d, ".test")
		if os.WriteFile(t, []byte("x"), 0o644) == nil {
			_ = os.Remove(t)
			return d
		}
	}
	return "."
}

func openStore() *store {
	s := &store{docs: map[string]json.RawMessage{}, file: filepath.Join(saveDir(), "welt.json")}
	for _, f := range []string{s.file, s.file + ".sicherung"} {
		b, err := os.ReadFile(f)
		if err != nil {
			continue
		}
		m := map[string]json.RawMessage{}
		if json.Unmarshal(b, &m) == nil {
			s.docs = m
			if f == s.file {
				_ = os.WriteFile(s.file+".sicherung", b, 0o644)
			} else {
				fmt.Println("  Hinweis: Der Spielstand war beschädigt, die Sicherung wurde geladen.")
			}
			break
		}
	}
	return s
}

// Letzter Gruß eines Fensters, das gerade zugeht: {Pfad: Inhalt}. Kommt auch an, wenn der Tab schon weg ist.
func (s *store) sichern(w http.ResponseWriter, r *http.Request) {
	if u, err := url.Parse(r.Header.Get("Origin")); r.Method != "POST" || err != nil || u.Host != r.Host {
		http.Error(w, "nein", http.StatusForbidden)
		return
	}
	m := map[string]json.RawMessage{}
	if json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&m) != nil {
		http.Error(w, "unlesbar", http.StatusBadRequest)
		return
	}
	s.Lock()
	for p, d := range m {
		if p == "" || len(p) > 300 || len(d) < 2 {
			continue
		}
		if strings.HasPrefix(p, "spieler/") { // Fotos fehlen hier, die alten behalten
			alt, neu := map[string]json.RawMessage{}, map[string]json.RawMessage{}
			if json.Unmarshal(s.docs[p], &alt) == nil && json.Unmarshal(d, &neu) == nil {
				for k, v := range neu {
					alt[k] = v
				}
				if b, err := json.Marshal(alt); err == nil {
					d = b
				}
			}
		}
		s.docs[p] = d
	}
	s.dirty = true
	s.Unlock()
	s.flush()
	w.WriteHeader(http.StatusNoContent)
}

func (s *store) flush() {
	s.Lock()
	if !s.dirty {
		s.Unlock()
		return
	}
	b, err := json.Marshal(s.docs)
	s.dirty = false
	s.Unlock()
	if err == nil {
		tmp := s.file + ".neu"
		if err = os.WriteFile(tmp, b, 0o644); err == nil {
			err = os.Rename(tmp, s.file)
		}
	}
	if err != nil {
		fmt.Println("  Speichern fehlgeschlagen:", err)
		s.Lock()
		s.dirty = true
		s.Unlock()
	}
}

// ---------- WebSocket (nur was das Spiel braucht) ----------
const maxMsg = 16 << 20

type client struct {
	id   string
	conn net.Conn
	out  chan []byte
	pres json.RawMessage
	once sync.Once
}

func (c *client) close() { c.once.Do(func() { _ = c.conn.Close() }) }

func writeFrame(w io.Writer, op byte, p []byte) error {
	h := []byte{0x80 | op}
	switch n := len(p); {
	case n < 126:
		h = append(h, byte(n))
	case n < 65536:
		h = append(h, 126, byte(n>>8), byte(n))
	default:
		h = append(h, 127)
		h = binary.BigEndian.AppendUint64(h, uint64(n))
	}
	_, err := w.Write(append(h, p...))
	return err
}

func readMsg(r *bufio.Reader) (byte, []byte, error) {
	var msg []byte
	var kind byte
	for {
		var h [2]byte
		if _, err := io.ReadFull(r, h[:]); err != nil {
			return 0, nil, err
		}
		fin, op, masked, n := h[0]&0x80 != 0, h[0]&15, h[1]&0x80 != 0, uint64(h[1]&127)
		if !masked {
			return 0, nil, errors.New("unmaskiert")
		}
		if n == 126 {
			var b [2]byte
			if _, err := io.ReadFull(r, b[:]); err != nil {
				return 0, nil, err
			}
			n = uint64(binary.BigEndian.Uint16(b[:]))
		} else if n == 127 {
			var b [8]byte
			if _, err := io.ReadFull(r, b[:]); err != nil {
				return 0, nil, err
			}
			n = binary.BigEndian.Uint64(b[:])
		}
		if n > maxMsg || uint64(len(msg))+n > maxMsg {
			return 0, nil, errors.New("zu groß")
		}
		var k [4]byte
		if _, err := io.ReadFull(r, k[:]); err != nil {
			return 0, nil, err
		}
		p := make([]byte, n)
		if _, err := io.ReadFull(r, p); err != nil {
			return 0, nil, err
		}
		for i := range p {
			p[i] ^= k[i&3]
		}
		if op >= 8 {
			return op, p, nil
		}
		if op != 0 {
			kind = op
		}
		msg = append(msg, p...)
		if fin {
			return kind, msg, nil
		}
	}
}

type hub struct {
	sync.Mutex
	cs   map[string]*client
	next int
	st   *store
	port int
}

type wire struct {
	A string          `json:"a"`
	P string          `json:"p,omitempty"`
	I int             `json:"i,omitempty"`
	T string          `json:"t,omitempty"`
	D json.RawMessage `json:"d,omitempty"`
}

func enc(v any) []byte { b, _ := json.Marshal(v); return b }

func (h *hub) cast(from string, b []byte, droppable bool) {
	h.Lock()
	defer h.Unlock()
	for id, c := range h.cs {
		if id == from {
			continue
		}
		if droppable && len(c.out) > 60 {
			continue
		}
		select {
		case c.out <- b:
		default:
			c.close()
		}
	}
}

func (h *hub) ws(w http.ResponseWriter, r *http.Request) {
	// Fremde Webseiten dürfen sich nicht mit dem Spiel verbinden.
	if o, err := url.Parse(r.Header.Get("Origin")); err != nil || o.Host != r.Host {
		http.Error(w, "nein", http.StatusForbidden)
		return
	}
	key := r.Header.Get("Sec-WebSocket-Key")
	hj, ok := w.(http.Hijacker)
	if key == "" || !ok {
		http.Error(w, "websocket erwartet", http.StatusBadRequest)
		return
	}
	conn, rw, err := hj.Hijack()
	if err != nil {
		return
	}
	_ = conn.SetDeadline(time.Time{})
	sum := sha1.Sum([]byte(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))
	fmt.Fprintf(conn, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n", base64.StdEncoding.EncodeToString(sum[:]))
	h.Lock()
	h.next++
	c := &client{id: "s" + strconv.FormatInt(time.Now().UnixMilli()%1e6, 36) + strconv.Itoa(h.next), conn: conn, out: make(chan []byte, 1024), pres: json.RawMessage("{}")}
	peers := map[string]json.RawMessage{}
	for id, o := range h.cs {
		peers[id] = o.pres
	}
	c.out <- enc(map[string]any{"a": "hallo", "id": c.id, "peers": peers, "adressen": addresses(h.port)})
	h.cs[c.id] = c
	n := len(h.cs)
	h.Unlock()
	fmt.Printf("  %s  Ein Laptop ist verbunden (%d gesamt)\n", time.Now().Format("15:04"), n)
	go func() {
		t := time.NewTicker(15 * time.Second)
		defer t.Stop()
		defer c.close()
		for {
			var err error
			_ = conn.SetWriteDeadline(time.Now().Add(20 * time.Second))
			select {
			case b, ok := <-c.out:
				if !ok {
					return
				}
				err = writeFrame(conn, 1, b)
			case <-t.C:
				err = writeFrame(conn, 9, nil)
			}
			if err != nil {
				return
			}
		}
	}()
	reply := func(i int, v any) {
		select {
		case c.out <- enc(map[string]any{"a": "r", "i": i, "v": v}):
		case <-time.After(10 * time.Second):
			c.close()
		}
	}
	for {
		_ = conn.SetReadDeadline(time.Now().Add(70 * time.Second))
		op, p, err := readMsg(rw.Reader)
		if err != nil || op == 8 {
			break
		}
		if op != 1 {
			continue
		}
		var m wire
		if json.Unmarshal(p, &m) != nil {
			continue
		}
		switch m.A {
		case "m":
			h.cast(c.id, enc(wire{A: "m", P: c.id, T: m.T, D: m.D}), false)
		case "pres":
			h.Lock()
			c.pres = m.D
			h.Unlock()
			h.cast(c.id, enc(wire{A: "pres", P: c.id, D: m.D}), true)
		case "get":
			h.st.Lock()
			v := h.st.docs[m.P]
			h.st.Unlock()
			if v == nil {
				v = json.RawMessage("null")
			}
			reply(m.I, v)
		case "col":
			out := map[string]json.RawMessage{}
			h.st.Lock()
			for k, v := range h.st.docs {
				if rest, ok := strings.CutPrefix(k, m.P+"/"); ok && !strings.Contains(rest, "/") {
					out[rest] = v
				}
			}
			h.st.Unlock()
			reply(m.I, out)
		case "set", "del":
			if m.P == "" || len(m.P) > 300 {
				continue
			}
			h.st.Lock()
			if m.A == "del" {
				for k := range h.st.docs {
					if k == m.P || strings.HasPrefix(k, m.P+"/") {
						delete(h.st.docs, k)
					}
				}
			} else {
				h.st.docs[m.P] = m.D
			}
			h.st.dirty = true
			h.st.Unlock()
			reply(m.I, true)
		}
	}
	h.Lock()
	delete(h.cs, c.id)
	n = len(h.cs)
	h.Unlock()
	c.close()
	h.cast(c.id, enc(wire{A: "bye", P: c.id}), false)
	h.st.flush()
	fmt.Printf("  %s  Ein Laptop hat das Spiel verlassen (%d übrig)\n", time.Now().Format("15:04"), n)
}

// ---------- Adressen im WLAN ----------
func addresses(port int) []string {
	main := ""
	if c, err := net.Dial("udp4", "192.0.2.1:9"); err == nil { // sendet nichts, fragt nur die Route ab
		main = c.LocalAddr().(*net.UDPAddr).IP.String()
		c.Close()
	}
	var ips []string
	ifs, _ := net.Interfaces()
	for _, i := range ifs {
		if i.Flags&net.FlagUp == 0 || i.Flags&net.FlagLoopback != 0 {
			continue
		}
		as, _ := i.Addrs()
		for _, a := range as {
			if n, ok := a.(*net.IPNet); ok {
				if v4 := n.IP.To4(); v4 != nil && !v4.IsLinkLocalUnicast() {
					ips = append(ips, v4.String())
				}
			}
		}
	}
	rank := func(s string) int {
		switch {
		case s == main:
			return 0
		case strings.HasPrefix(s, "192.168."):
			return 1
		case strings.HasPrefix(s, "10."):
			return 2
		}
		return 3
	}
	sort.SliceStable(ips, func(a, b int) bool { return rank(ips[a]) < rank(ips[b]) })
	out := []string{}
	for _, ip := range ips {
		out = append(out, fmt.Sprintf("http://%s:%d", ip, port))
	}
	return out
}

func openBrowser(u string) {
	if os.Getenv("INSELHERZ_KEIN_BROWSER") != "" {
		return
	}
	switch runtime.GOOS {
	case "windows":
		_ = exec.Command("rundll32", "url.dll,FileProtocolHandler", u).Start()
	case "darwin":
		_ = exec.Command("open", u).Start()
	default:
		_ = exec.Command("xdg-open", u).Start()
	}
}

func laeuftSchon(port int) bool {
	cl := http.Client{Timeout: time.Second}
	r, err := cl.Get(fmt.Sprintf("http://localhost:%d/inselherz", port))
	if err != nil {
		return false
	}
	defer r.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(r.Body, 20))
	return string(b) == "inselherz"
}

func main() {
	port := 7777
	if p, err := strconv.Atoi(os.Getenv("INSELHERZ_PORT")); err == nil {
		port = p
	}
	if !laeuftSchon(port) {
		aktualisieren()
	}
	var ln net.Listener
	var err error
	for i := 0; i < 10; i++ {
		if ln, err = net.Listen("tcp", fmt.Sprintf(":%d", port)); err == nil {
			break
		}
		// Läuft das Spiel schon? Dann einfach das Fenster öffnen.
		if laeuftSchon(port) {
			fmt.Println("\n  Inselherz läuft schon. Ich öffne es im Browser.")
			openBrowser(fmt.Sprintf("http://localhost:%d", port))
			time.Sleep(3 * time.Second)
			return
		}
		port++
	}
	if ln == nil {
		fmt.Println("Kein freier Anschluss gefunden:", err)
		time.Sleep(15 * time.Second)
		os.Exit(1)
	}
	st := openStore()
	h := &hub{cs: map[string]*client{}, st: st, port: port}
	sub, _ := fs.Sub(webFS, "web")
	files := http.FileServer(http.FS(sub))
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", h.ws)
	mux.HandleFunc("/sichern", st.sichern)
	mux.HandleFunc("/inselherz", func(w http.ResponseWriter, r *http.Request) { io.WriteString(w, "inselherz") })
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		files.ServeHTTP(w, r)
	})
	go func() {
		for range time.Tick(3 * time.Second) {
			st.flush()
		}
	}()
	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt, syscall.SIGTERM, syscall.SIGHUP)
	go func() { <-sig; st.flush(); os.Exit(0) }()

	fmt.Print("\n  ==========================================\n")
	fmt.Print("   INSELHERZ läuft. Lass dieses Fenster offen!\n")
	fmt.Print("  ==========================================\n\n")
	fmt.Printf("  Dieser Laptop:    http://localhost:%d\n", port)
	if a := addresses(port); len(a) > 0 {
		fmt.Printf("  Zweiter Laptop:   %s\n", a[0])
		for _, x := range a[1:] {
			fmt.Printf("       oder:        %s\n", x)
		}
		fmt.Print("\n  Beide Laptops müssen im selben WLAN sein.\n")
	} else {
		fmt.Print("\n  Kein WLAN gefunden. Zu zweit geht es, sobald beide im selben Netz sind.\n")
	}
	fmt.Printf("  Spielstand:       %s\n\n", st.file)
	go func() { time.Sleep(400 * time.Millisecond); openBrowser(fmt.Sprintf("http://localhost:%d", port)) }()
	srv := &http.Server{Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	fmt.Println(srv.Serve(ln))
	st.flush()
}
