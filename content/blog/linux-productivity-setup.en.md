---
title: 'My computer is a text file'
date: '2026-12-30'
excerpt: 'I work on Linux with NixOS and Hyprland: a system in one file, a calendar that tells me when to leave and a local AI one key away.'
category: 'tools'
tags: ['linux', 'nixos', 'hyprland', 'productivity', 'local-ai']
author: 'Angel Batlles'
image: '/images/contents/linux-setup-desktop.jpg'
recap:
  - scene: written
    text: 'My computer is written in a file: programs, services, desktop. All of it.'
  - scene: tiles
    text: 'I have 206 keyboard shortcuts and I know one: the one that finds the rest.'
  - scene: local
    text: 'One key, and I can ask an AI that lives in my own PC.'
  - scene: rewind
    text: "Did I break something? I go back to the copy from an hour ago. That's why I dare to try things."
---

Most talk about productivity is about going faster. My desktop is about something else: deciding less. What time do I have to leave, which version did I install, how did I leave it last time. Each of those questions is small, but they show up all day long.

So I try to answer them once and write the answer down.

![My desktop: part of the system's configuration on the left, the resource monitor and a terminal on the right](/images/contents/linux-setup-desktop.webp)

## The system, in writing

I use NixOS, a Linux you don't set up by clicking around: you describe it. My computer is a file of about 500 lines. Programs, services, fonts, graphics drivers: it's all there.

```nix
programs.hyprland.enable = true;

services.ollama = {
  enable = true;
  loadModels = [ "gemma3:12b" "gemma3:4b" "qwen3:8b" ];
};
```

If I want something new, I add it and rebuild. If I remove it, it's really gone. And I don't have to remember what I installed six months ago, because I can read it.

## Breaking things without fear

Every time I rebuild the system, the previous version stays in the boot menu. On top of that, a copy of the system is saved every hour: I keep the last four, plus one a day for the last week.

> What makes me try things isn't being brave. It's knowing the way back.

## 206 shortcuts and I know one

My desktop is Hyprland and I hardly touch the mouse: everything goes through the keyboard. I have 206 shortcuts. Do I know them all? Not even close.

I know one: the one that opens the search. I type what I want to do and it tells me which keys to press.

![The shortcut search, showing every shortcut about windows](/images/contents/linux-setup-shortcuts.webp)

## An AI one key away

`Super + Y` opens a box in the middle of the screen. I type a question and a model running on my own graphics card answers, loaded since I turned the computer on. No tabs, no account, no cost per question. It only goes online when it has to search for something or read a page.

![The chat with the local AI, explaining git worktree in Spanish](/images/contents/linux-setup-local-ai.webp)

It doesn't replace the big models: for serious coding I still use the hosted ones. But for the ten-second question, the one that made you open the browser and end up somewhere else, it's perfect.

I also have the way back: an alias called `gaming` that kicks it out of memory when I want to play.

## The calendar that tells me when to leave

The bar at the top always shows what I have next. If I hover over it, the whole year opens up with the events from all my Google calendars, each in its own color.

![My calendar, in Spanish: the next event in the bar and, below, the list with the time to leave and the minutes by car](/images/contents/linux-setup-calendar.webp)

The best part is the yellow line. If the event has an address, a script works out how long the drive takes with the expected traffic and tells me what time to leave. I get a notification ten minutes before, and another one when it's time to go.

A normal calendar tells you when something starts. This one answers the question I really have: when do I get up from the chair.

*(The events in the screenshot are made up.)*

## Every project brings its own tools

My projects have a `flake.nix`: the list of what they need to run. This site's, for example:

```nix
packages = with pkgs; [
  nodejs_24
  pnpm
  libwebp
];
```

I go into the folder, run `nix develop` and have everything, in the exact versions. The README that says "install this first" becomes something you can run.

## Small things count too

What I use the most isn't always the most impressive. This is just a few lines in my terminal:

```bash
remind 20m "walk Pam"
```

Twenty minutes later I get a notification. Pam appreciates it.

## What the screenshot doesn't show

- **I didn't build it all.** The look comes from [Hyprland-Dots](https://github.com/LinuxBeginnings/Hyprland-Dots), an open source project. I've been changing whatever bothered me.
- **It's hard at first.** NixOS does things its own way, and what is one command on another Linux can take an afternoon here.
- **You can waste time too.** Tweaking your desktop looks a lot like working, and it isn't.

> A good desktop doesn't make you faster. It interrupts you less.

---

*By the way: I have the whole system in one file, hourly copies and versions in the boot menu. And in that same folder there's a `configuration.backup.nix`. Nobody's perfect.*
