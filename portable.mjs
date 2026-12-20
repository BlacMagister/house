import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const data = {};
for (const file of readdirSync("public"))
  data["/" + file] = readFileSync("public/" + file).toString("base64");
const inline = readFileSync("dist/index.html", "utf8")
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, url) => "<style>" + readFileSync("dist" + url, "utf8") + "</style>",
  )
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, url) =>
      '<script type="module">window.villaAssets=Object.fromEntries(Object.entries(' +
      JSON.stringify(data) +
      ').map(([name,b64])=>[name,URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:name.endsWith(".jpg")?"image/jpeg":"application/octet-stream"}))]));\n' +
      readFileSync("dist" + url, "utf8").replaceAll("</script", "<\\/script") +
      "</script>",
  );
writeFileSync("dist/Villa-Sora.html", "\uFEFF" + inline);
