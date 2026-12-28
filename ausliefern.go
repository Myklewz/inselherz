// Liefert die Spieldateien aus: einmal beim Start zusammengepackt, danach nur noch verschickt.
//
// Nach einem Update darf kein Laptop alte Dateien behalten. Deshalb fragt der Browser nach den
// Seiten selbst jedes Mal nach (no-cache mit ETag), und die Skripte heißen in der Seite nach ihrem
// Inhalt (js/ui.js?v=Prüfsumme). Neuer Inhalt, neuer Name. Nur unter genau diesem Namen darf der
// Browser eine Datei behalten, ohne zu fragen.
package main

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"io/fs"
	"net/http"
	"path"
	"regexp"
	"strings"
	"time"
)

type datei struct {
	art, summe   string
	roh, gepackt []byte // gepackt: nil, wenn es nichts bringt
}

type auslage map[string]*datei

var dateiArt = map[string]string{
	".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".txt": "text/plain; charset=utf-8",
	".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json",
}

var verweis = regexp.MustCompile(`(src="|url\()([a-z./]*[A-Za-z0-9_-]+\.(?:js|woff2|webp))(["\)])`)

func summeVon(b []byte) string { s := sha256.Sum256(b); return hex.EncodeToString(s[:8]) }

func neueAuslage(sub fs.FS) auslage {
	a := auslage{}
	_ = fs.WalkDir(sub, ".", func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		b, err := fs.ReadFile(sub, p)
		if err != nil {
			return err
		}
		art := dateiArt[path.Ext(p)]
		if art == "" {
			art = http.DetectContentType(b)
		}
		a[p] = &datei{art: art, roh: b, summe: summeVon(b)}
		return nil
	})
	// Kennung der ganzen Version, damit der Browser auch selbst gemachte Bilder erneuert
	var alles strings.Builder
	_ = fs.WalkDir(sub, "js", func(p string, d fs.DirEntry, err error) error {
		if q := a[p]; q != nil {
			alles.WriteString(q.summe)
		}
		return nil
	})
	if q := a["lib/three.min.js"]; q != nil {
		alles.WriteString(q.summe)
	}
	kopf := []byte(`<meta charset="utf-8"><meta name="stand" content="` + summeVon([]byte(alles.String())) + `">`)
	for p, q := range a {
		if path.Ext(p) != ".html" {
			continue
		}
		q.roh = verweis.ReplaceAllFunc(q.roh, func(m []byte) []byte {
			t := verweis.FindSubmatch(m)
			z := a[path.Join(path.Dir(p), string(t[2]))]
			if z == nil {
				return m
			}
			return []byte(string(t[1]) + string(t[2]) + "?v=" + z.summe + string(t[3]))
		})
		q.roh = bytes.Replace(q.roh, []byte(`<meta charset="utf-8">`), kopf, 1)
		q.summe = summeVon(q.roh)
	}
	for _, q := range a {
		if !strings.HasPrefix(q.art, "text/") && q.art != "image/svg+xml" && q.art != "application/json" {
			continue
		}
		var z bytes.Buffer
		g, _ := gzip.NewWriterLevel(&z, gzip.BestCompression)
		_, _ = g.Write(q.roh)
		if g.Close() == nil && z.Len() < len(q.roh)*9/10 {
			q.gepackt = z.Bytes()
		}
	}
	return a
}

func (a auslage) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" && r.Method != "HEAD" {
		http.Error(w, "nur lesen", http.StatusMethodNotAllowed)
		return
	}
	p := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
	if a[path.Join(p, "index.html")] != nil {
		if p != "" && !strings.HasSuffix(r.URL.Path, "/") { // sonst stimmen die Verweise in der Seite nicht
			http.Redirect(w, r, "/"+p+"/", http.StatusFound)
			return
		}
		p = path.Join(p, "index.html")
	}
	q := a[p]
	if q == nil {
		http.NotFound(w, r)
		return
	}
	h := w.Header()
	h.Set("Content-Type", q.art)
	h.Set("X-Content-Type-Options", "nosniff")
	if v := r.URL.Query().Get("v"); v != "" && v == q.summe {
		h.Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		h.Set("Cache-Control", "no-cache")
	}
	b, marke := q.roh, q.summe
	if q.gepackt != nil {
		h.Set("Vary", "Accept-Encoding")
		if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") && r.Header.Get("Range") == "" {
			b, marke = q.gepackt, q.summe+"-z"
			h.Set("Content-Encoding", "gzip")
		}
	}
	h.Set("ETag", `"`+marke+`"`)
	http.ServeContent(w, r, "", time.Time{}, bytes.NewReader(b))
}
