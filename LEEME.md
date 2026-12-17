# Flores infinitas — versión minimalista

Al abrir la página, la mariposa escribe «Para ti, Allyson» con partículas violetas. La dedicatoria dura 11,75 segundos, incluidos 3 segundos con el mensaje completo. Después empieza el bucle original del ramo. Para repetir la dedicatoria, recarga la página.

Con la preferencia de movimiento reducido se omite la introducción y se muestra el ramo en pausa. Si WebGL no está disponible, se usa el video de respaldo y, si tampoco se puede reproducir, se muestra la imagen.

## Publicar en GitHub Pages

1. Descomprime el ZIP; el archivo index.html debe estar en la raíz de tu repositorio.
2. Sube todos los archivos, incluidos assets y .nojekyll, a la rama main.
3. En Settings > Pages, selecciona Deploy from a branch, main, /(root) y guarda.
4. Si ya publicaste el proyecto, reemplaza su contenido por esta versión y haz commit / push a la misma rama. Mantendrás tu enlace.

Para Cloudflare Pages, sube el ZIP directamente en Direct Upload. No requiere instalación ni compilación.

## Música

La canción intenta empezar al abrir la página. Si el navegador bloquea el inicio automático, toca el ramo, haz clic o pulsa **Poner música**. La canción se repite completa. Al pulsar **Pausar música**, queda en pausa hasta que vuelvas a pulsar el botón.

Para cambiar de canción, conserva el nombre `assets/musica.mp3` y cambia el valor de `?v=` del audio en `index.html` en la misma publicación. Así el navegador solicita la versión nueva. Puedes usar los primeros 12 caracteres del SHA-256 del MP3, que se obtiene en PowerShell con `(Get-FileHash .\assets\musica.mp3).Hash.Substring(0,12).ToLower()`.

## Prueba

Abre `index.html` directamente o con Live Server. Comprueba que al tocar el ramo suena la música, que puedes pausarla y reanudarla y que, al terminar la canción, vuelve al inicio. En la pestaña Red del navegador, con Live Server, filtra por `musica.mp3` y comprueba la versión de la URL y el estado 200 o 206.

La animación se puede girar arrastrando y acercar mediante rueda o pellizco. La URL con `?modo=video` permite comprobar el video de respaldo.
