package main

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// Wird beim Bauen gesetzt (bauen.sh). "" heißt: selbst gebaut, keine Updates.
var version = ""

const quelle = "https://raw.githubusercontent.com/Myklewz/inselherz/main/"

func hole(url string, frist time.Duration, max int64) ([]byte, error) {
	c := http.Client{Timeout: frist}
	r, err := c.Get(url)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, fmt.Errorf("Antwort %d", r.StatusCode)
	}
	return io.ReadAll(io.LimitReader(r.Body, max))
}

// Holt eine neuere Version, tauscht das Programm aus und startet es neu.
// Geht irgendetwas schief, läuft einfach die vorhandene Version weiter.
func aktualisieren() {
	ich, err := os.Executable()
	if err != nil {
		return
	}
	if e, err := filepath.EvalSymlinks(ich); err == nil {
		ich = e
	}
	alt, neu := ich+".alt", ich+".neu"
	_ = os.Remove(alt)
	if version == "" || os.Getenv("INSELHERZ_KEIN_UPDATE") != "" {
		return
	}
	basis := quelle
	if q := os.Getenv("INSELHERZ_QUELLE"); q != "" {
		basis = q
	}
	b, err := hole(basis+"version.txt", 5*time.Second, 1000)
	if err != nil {
		return // kein Internet
	}
	f := strings.Fields(string(b)) // Version, Prüfsumme Windows, Prüfsumme Linux
	if len(f) != 3 || len(f[0]) != len(version) || f[0] <= version {
		return
	}
	datei, summe := "inselherz-linux", f[2]
	if runtime.GOOS == "windows" {
		datei, summe = "Inselherz.exe", f[1]
	} else if runtime.GOOS != "linux" {
		return
	}
	fmt.Print("\n  Neue Version gefunden, einen Moment ...\n")
	if b, err = hole(basis+datei, 3*time.Minute, 200<<20); err != nil {
		fmt.Println("  Herunterladen hat nicht geklappt, ich starte die vorhandene Version.")
		return
	}
	if s := sha256.Sum256(b); hex.EncodeToString(s[:]) != summe {
		fmt.Println("  Das Update war unvollständig, ich starte die vorhandene Version.")
		return
	}
	if os.WriteFile(neu, b, 0o755) != nil {
		return
	}
	// Ein laufendes Programm lässt sich umbenennen, aber nicht überschreiben
	if os.Rename(ich, alt) != nil {
		_ = os.Remove(neu)
		return
	}
	if os.Rename(neu, ich) != nil {
		_ = os.Rename(alt, ich)
		_ = os.Remove(neu)
		return
	}
	fmt.Println("  Aktualisiert.")
	c := exec.Command(ich, os.Args[1:]...)
	c.Env = append(os.Environ(), "INSELHERZ_KEIN_UPDATE=1")
	c.Stdin, c.Stdout, c.Stderr = os.Stdin, os.Stdout, os.Stderr
	signal.Ignore(os.Interrupt)
	if c.Start() != nil {
		signal.Reset(os.Interrupt)
		return
	}
	_ = c.Wait()
	os.Exit(0)
}
