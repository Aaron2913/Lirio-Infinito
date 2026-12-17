# Flores infinitas — versión minimalista

Solo muestra el ramo animado, la mariposa y el botón de música. Se eliminaron la cabecera, el código visible, la barra de reproducción, los ajustes, el selector de archivos, el volumen y el pie de página. La animación 3D se repite automáticamente, salvo que el dispositivo tenga activada la preferencia de movimiento reducido. Conserva el modo de video de respaldo automático y una imagen si no se puede reproducir el video.

## Publicar en GitHub Pages

1. Descomprime el ZIP; el archivo index.html debe estar en la raíz de tu repositorio.
2. Sube todos los archivos, incluidos assets y .nojekyll, a la rama main.
3. En Settings > Pages, selecciona Deploy from a branch, main, /(root) y guarda.
4. Si ya publicaste el proyecto, reemplaza su contenido por esta versión y haz commit / push a la misma rama. Mantendrás tu enlace.

Para Cloudflare Pages, sube el ZIP directamente en Direct Upload. No requiere instalación ni compilación.

## Música

Pulsa **Poner música** para escuchar el instrumental; vuelve a pulsar para pausarlo. Para cambiar la canción de todos los visitantes, sustituye assets/musica.mp3 por un archivo MP3 propio o con permiso de publicación, conservando exactamente el nombre.

## Prueba

Para abrir localmente: index.html, o Live Server. La animación se puede girar arrastrando y acercar mediante rueda o pellizco. La URL con ?modo=video permite comprobar el respaldo.
