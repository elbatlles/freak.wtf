---
title: 'Mi ordenador es un fichero de texto'
date: '2026-12-30'
excerpt: 'Trabajo en Linux con NixOS y Hyprland: el sistema en un fichero, un calendario que me dice cuándo salir y una IA local a una tecla.'
category: 'tools'
tags: ['linux', 'nixos', 'hyprland', 'productividad', 'ia-local']
author: 'Angel Batlles'
image: '/images/contents/linux-setup-desktop.jpg'
recap:
  - scene: written
    text: 'Mi ordenador está escrito en un fichero: programas, servicios, escritorio. Todo.'
  - scene: tiles
    text: 'Tengo 206 atajos de teclado y me sé uno: el que busca los demás.'
  - scene: local
    text: 'Con una tecla le pregunto a una IA que vive en mi propio PC.'
  - scene: rewind
    text: '¿Rompo algo? Vuelvo a la copia de hace una hora. Por eso me atrevo a probar.'
---

Cuando se habla de productividad casi siempre se habla de ir más rápido. Mi escritorio va de otra cosa: de decidir menos. A qué hora tengo que salir, qué versión instalé, cómo lo dejé la última vez. Cada una de esas preguntas es pequeña, pero aparecen todo el día.

Así que intento contestarlas una sola vez y dejarlo escrito.

![Mi escritorio: a la izquierda, un trozo de la configuración del sistema; a la derecha, el monitor de recursos y una terminal](/images/contents/linux-setup-desktop.webp)

## El sistema, por escrito

Uso NixOS, un Linux que no se configura a base de clics: se describe. Mi ordenador es un fichero de unas 500 líneas. Los programas, los servicios, las fuentes, los drivers de la gráfica: todo está ahí.

```nix
programs.hyprland.enable = true;

services.ollama = {
  enable = true;
  loadModels = [ "gemma3:12b" "gemma3:4b" "qwen3:8b" ];
};
```

Si quiero algo nuevo, lo añado y reconstruyo. Si lo quito, desaparece de verdad. Y no tengo que recordar qué instalé hace seis meses, porque puedo leerlo.

## Romper sin miedo

Cada vez que reconstruyo el sistema, la versión anterior sigue en el menú de arranque. Además, se guarda una copia del sistema cada hora: conservo las últimas cuatro y una por día de la última semana.

> Lo que me hace probar cosas no es ser valiente. Es saber volver.

## 206 atajos y me sé uno

Mi escritorio es Hyprland y casi no toco el ratón: todo va por teclado. Tengo 206 atajos. ¿Me los sé? Ni de lejos.

Me sé uno: el que abre el buscador. Escribo lo que quiero hacer y me dice qué teclas son.

![El buscador de atajos, con todos los que hablan de ventanas](/images/contents/linux-setup-shortcuts.webp)

## Una IA a una tecla

`Super + Y` abre un cuadro en medio de la pantalla. Escribo la pregunta y me contesta un modelo que corre en mi tarjeta gráfica, cargado desde que enciendo el ordenador. Sin pestañas, sin cuenta y sin coste por pregunta. Solo sale a internet si tiene que buscar algo o leer una página.

![El chat con la IA local, explicando qué es git worktree](/images/contents/linux-setup-local-ai.webp)

No sustituye a los modelos grandes: para programar en serio sigo usando los de fuera. Pero para la duda de diez segundos, la que te hacía abrir el navegador y acabar en otra cosa, es perfecta.

También tengo el camino contrario: un alias llamado `gaming` que la echa de la memoria cuando quiero jugar.

## El calendario que me dice cuándo salir

La barra de arriba siempre muestra lo próximo que tengo. Si paso el ratón por encima, se abre el año entero con los eventos de todos mis calendarios de Google, cada uno con su color.

![Mi calendario: el próximo evento en la barra y, debajo, la lista con la hora de salir y los minutos en coche](/images/contents/linux-setup-calendar.webp)

Lo mejor es la línea amarilla. Si el evento tiene dirección, un script calcula cuánto tardo en coche con el tráfico previsto y me dice a qué hora tengo que salir. Diez minutos antes salta un aviso, y otro cuando ya toca irse.

Un calendario normal te dice a qué hora empieza algo. Este contesta a la pregunta que de verdad me hago: cuándo me levanto de la silla.

*(La agenda de la captura es inventada.)*

## Cada proyecto trae sus herramientas

Mis proyectos llevan un `flake.nix`: la lista de lo que necesitan para funcionar. El de esta web, por ejemplo:

```nix
packages = with pkgs; [
  nodejs_24
  pnpm
  libwebp
];
```

Entro en la carpeta, ejecuto `nix develop` y lo tengo todo, con las versiones exactas. El README que dice «instala esto antes» se convierte en algo que se ejecuta.

## Los pequeños también cuentan

Lo que más uso no siempre es lo más espectacular. Esto son unas pocas líneas en mi terminal:

```bash
remind 20m "sacar a Pam"
```

Y a los veinte minutos salta un aviso. Pam lo agradece.

## Lo que no se ve en la captura

- **No lo hice todo yo.** El aspecto parte de [Hyprland-Dots](https://github.com/LinuxBeginnings/Hyprland-Dots), un proyecto abierto. Yo he ido cambiando lo que me molestaba.
- **Cuesta al principio.** NixOS hace las cosas a su manera, y lo que en otro Linux es un comando aquí puede ser una tarde.
- **También se pierde tiempo.** Ajustar el escritorio se parece mucho a trabajar, y no lo es.

> Un buen escritorio no te hace más rápido. Te interrumpe menos.

---

*Por cierto: tengo el sistema entero en un fichero, copias cada hora y versiones en el arranque. Y en esa misma carpeta hay un `configuration.backup.nix`. Nadie es perfecto.*
