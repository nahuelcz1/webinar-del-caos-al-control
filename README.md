# Del caos al control en Recursos Humanos

Presentación web del webinar de Punto OK (18/12/2026), con el método ORDEN en 5 pasos.

Publicada en https://nahuelcz1.github.io/webinar-del-caos-al-control/

- `index.html`: presentación web interactiva (32 slides).
- `original.html`: versión original en formato de diapositivas 16:9.
- `apk/PuntoOK.apk`: la app de colaboradores que se instala sola en el teléfono en vivo.

## Para el presentador: el teléfono en vivo (slide 16)

El slide 16 muestra un teléfono Android real (Genymotion) con PuntoOK abierta.
Necesitás el **token de Genymotion** que te pasa el equipo (no está en el repo).

**La primera vez, en tu Chrome:**

1. Abrí el link de la presentación y andá al slide 16.
2. Tocá **Encender teléfono**: te pide solo el **token**. Pegalo y tocá
   **Guardar y encender**. El teléfono se enciende solo y el token queda guardado
   en tu navegador: no se vuelve a pedir (salvo que uses una ventana de incógnito
   o borres los datos del sitio).

**El día del webinar:**

1. En el slide 16, tocá **Encender teléfono** unos minutos antes de mostrarlo.
   Tarda 1 o 2 minutos en encender y unos segundos más en abrir PuntoOK
   (mientras tanto se ve "Abriendo PuntoOK…").
2. Si PuntoOK pide permiso de ubicación, tocá **While using the app**.
3. Usá el mouse como si fuera tu dedo. Mientras el mouse está sobre el teléfono,
   el teclado escribe en la app; al sacarlo, las flechas vuelven a cambiar de slide.
4. **Contraseña:** en Android, PuntoOK la muestra mientras se escribe. Antes de
   escribirla activá el **ojo** (o **Ctrl + Shift + H**): la pantalla se desenfoca
   y el público no la ve. Volvé a tocarlo al terminar.
5. Al terminar la demo, tocá **Apagar**. Cada minuto encendido cuesta US$0,06.

Después del webinar: **Ctrl + Shift + G → Borrar token**.

## Cómo verla en tu equipo

Abrí `index.html` en Chrome, o levantá un servidor local en esta carpeta:

```
python -m http.server 5178
```

y entrá a http://localhost:5178/

## Atajos

- Flechas o barra espaciadora: pasar de slide
- G: ver todas las diapositivas
- F: pantalla completa
- M: marcador para dibujar sobre el slide
- Ctrl + Shift + G: configurar el token de Genymotion (slide 16)
- Ctrl + Shift + H: ocultar la pantalla del teléfono (slide 16)
