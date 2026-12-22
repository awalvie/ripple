// Package web holds the built app.
package web

import "embed"

//go:embed all:dist
var Dist embed.FS
