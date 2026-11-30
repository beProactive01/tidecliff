package main

import (
	"bytes"
	"fmt"
	"io"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

func main() {
	log.SetFlags(0)
	executable, err := os.Executable()
	if err != nil {
		log.Fatal(err)
	}

	dist := filepath.Join(filepath.Dir(executable), "..", "dist")
	root, err := os.OpenRoot(dist)
	if err != nil {
		log.Fatalf("Game files are missing. Extract the entire ZIP before starting. (%v)", err)
	}
	defer root.Close()
	index, err := root.ReadFile("index.html")
	if err != nil {
		log.Fatalf("Game files are missing. Extract the entire ZIP before starting. (%v)", err)
	}

	// Windows may register .js as plain text, which browsers reject for modules.
	mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
	files := http.FileServerFS(root.FS())
	client := &http.Client{
		Timeout:   750 * time.Millisecond,
		Transport: &http.Transport{},
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
	defer client.CloseIdleConnections()

	for port := 5193; port <= 5203; port++ {
		address := fmt.Sprintf("127.0.0.1:%d", port)
		url := "http://" + address + "/"
		listener, err := net.Listen("tcp4", address)
		if err != nil {
			if sameGame(client, url, index) {
				openBrowser(url)
				return
			}
			continue
		}

		server := &http.Server{
			ReadHeaderTimeout: 5 * time.Second,
			IdleTimeout:       30 * time.Second,
			Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.Host != address {
					http.Error(w, "Open the game from the launcher.", http.StatusBadRequest)
					return
				}
				files.ServeHTTP(w, r)
			}),
		}

		fmt.Printf("Saltwater Days: %s\nKeep this window open while you play. Close it to stop the local server.\n", url)
		if port != 5193 {
			fmt.Println("The default port is busy. Saves are stored separately for this address.")
		}
		openBrowser(url)
		log.Fatal(server.Serve(listener))
	}
	log.Fatal("Ports 5193-5203 are busy. Close any earlier game servers and try again.")
}

func sameGame(client *http.Client, url string, index []byte) bool {
	response, err := client.Get(url)
	if err != nil {
		return false
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return false
	}
	body, err := io.ReadAll(io.LimitReader(response.Body, int64(len(index)+1)))
	return err == nil && bytes.Equal(body, index)
}

func openBrowser(url string) {
	// Also useful when choosing a browser manually or testing the release launcher.
	if len(os.Args) == 2 && os.Args[1] == "--no-browser" {
		fmt.Println("Open " + url + " in a WebGPU browser.")
		return
	}
	var command *exec.Cmd
	if runtime.GOOS == "windows" {
		command = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url)
	} else {
		command = exec.Command("open", url)
	}
	if err := command.Run(); err != nil {
		fmt.Printf("Open %s in a WebGPU browser.\n", url)
	}
}
