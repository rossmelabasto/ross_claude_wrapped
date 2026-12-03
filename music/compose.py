#!/usr/bin/env python3
"""Writes the soundtrack of the video as MIDI and renders it with FluidSynth + a SoundFont.

    python music/compose.py [--soundfont /path/GeneralUser-GS.sf2] [--out public/music.mp3]

Needs: python3, `pip install mido`, fluidsynth, ffmpeg, and a General MIDI SoundFont
(GeneralUser GS, https://schristiancollins.com/generaluser.php, free for any use).

The video is built on a fixed grid so the music can be pre-rendered and shipped with the repo:
96 bpm -> 1 bar = 2.5 s = 75 frames @ 30 fps, and every scene lasts exactly 2 bars (5 s), so every
scene cut lands on a downbeat. Each scene gets its own groove, so the track changes rhythm with the video:

 bars  scene            groove
 0-1   intro            sparse pluck + pad, snare build into the first cut
 2-3   messages         EDM drop (four on the floor, sidechain pumping, saw stabs)
 4-5   hours            trap half-time (808 bass, rhythmic Rhodes)
 6-7   favourite word   funk (slap bass, clavinet, brass hits)
 8-9   favourite hour   night pulse (deep kick, pizzicato arpeggio, dark strings)
 10-11 streak           rock (distorted guitar power chords, big drums, tom fill)
 12-13 tools            techno (acid bass 16ths, riser)
 14-15 models           breakdown (piano + strings, snare roll, one beat of silence before the drop)
 16-17 tokens           second drop with a lead melody
 18-19 projects         half-time orchestral (hits, tremolo strings, timpani-like toms)
 20-22 finale           everything at once, then one last chord that rings out

C minor, chords Cm - Eb - Bb - Fm (i - III - VII - iv), no hi-hats on purpose.
"""
import argparse
import os
import subprocess
import tempfile

import mido

TPB = 480
BEAT, S8, S16, BAR = TPB, TPB // 2, TPB // 4, TPB * 4
BPM = 96
BARS = 23

CHORDS = [[48, 51, 55], [51, 55, 58], [46, 50, 53], [53, 56, 60]]  # Cm Eb Bb Fm
ROOTS = [36, 39, 34, 41]
PENTA = [60, 63, 65, 67, 70, 72, 75, 77]  # C minor pentatonic for leads

PAD, ARP, BASS, LEAD, KEYS, STR, GTR, FX, DRUM = 0, 1, 2, 3, 4, 5, 6, 7, 9
MELODIC = (PAD, ARP, BASS, LEAD, KEYS, STR, GTR)

# GM drum notes (no hi-hats)
KICK, RIM, SNARE, CLAP, TOM_L, TOM_M, TOM_H, CRASH = 36, 37, 38, 39, 45, 47, 50, 49


class Song:
    def __init__(self):
        self.ev = []

    def prog(self, ch, p, tick=0):
        self.ev.append((tick, 0, mido.Message("program_change", channel=ch, program=p)))

    def cc(self, ch, ctl, val, tick=0):
        self.ev.append((tick, 0, mido.Message("control_change", channel=ch, control=ctl, value=max(0, min(127, int(val))))))

    def note(self, ch, tick, dur, n, vel=100):
        vel = max(1, min(127, int(vel)))
        self.ev.append((tick, 2, mido.Message("note_on", channel=ch, note=int(n), velocity=vel)))
        self.ev.append((tick + max(1, int(dur)), 1, mido.Message("note_off", channel=ch, note=int(n), velocity=0)))

    def save(self, path, tail=TPB * 8):
        track = mido.MidiTrack()
        track.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM), time=0))
        end = max(t for t, _, _ in self.ev) + tail
        prev = 0
        for tick, _, msg in sorted(self.ev, key=lambda e: (e[0], e[1])):
            track.append(msg.copy(time=tick - prev))
            prev = tick
        track.append(mido.MetaMessage("end_of_track", time=end - prev))
        mid = mido.MidiFile(type=0, ticks_per_beat=TPB)
        mid.tracks.append(track)
        mid.save(path)


def compose():
    s = Song()
    for ch in MELODIC:
        s.cc(ch, 91, 30)  # a little reverb everywhere
    s.cc(PAD, 10, 64); s.cc(KEYS, 10, 40); s.cc(ARP, 10, 85); s.cc(STR, 10, 64); s.cc(GTR, 10, 50); s.cc(LEAD, 10, 75)

    def d(t0, step, note, vel=100):
        s.note(DRUM, t0 + step * S16, S16, note, vel)

    def duck(t0, depth=25):
        """Fake sidechain: expression (CC11) dips at every kick and recovers before the next."""
        for beat in range(4):
            t = t0 + beat * BEAT
            for off, v in ((0, depth), (S16 // 2, depth + 15), (S16, 60), (S16 * 2, 85), (S16 * 3, 105), (S8 * 2 - 10, 127)):
                for ch in (PAD, BASS, KEYS, ARP, LEAD):
                    s.cc(ch, 11, v, t + off)

    def reset(t0):
        for ch in MELODIC:
            s.cc(ch, 11, 127, t0)

    def pad(t0, chord, vel=70, octave=0, dur=BAR - 10):
        for n in chord:
            s.note(PAD, t0, dur, n + octave, vel)

    # ------------------------------------------------------------------ sections
    def intro(bar, t0, idx):
        s.prog(PAD, 89); s.prog(ARP, 12); s.prog(KEYS, 4)
        pad(t0, CHORDS[idx], 55)
        for i in range(8):  # marimba pluck, ascending
            s.note(ARP, t0 + i * S8, S8 - 15, CHORDS[idx][i % 3] + 12 + (12 if i > 4 else 0), 70 + i * 3)
        if bar == 1:
            for st in range(16):  # snare build into the first cut
                d(t0, st, SNARE, 35 + st * 5)
            s.prog(FX, 119); s.note(FX, t0, BAR, 60, 105)
            d(t0, 0, KICK, 100); d(t0, 8, KICK, 100)

    def edm(bar, t0, idx, lead=False, crash=False):
        s.prog(PAD, 89); s.prog(BASS, 38); s.prog(KEYS, 81)
        duck(t0)
        for st in (0, 4, 8, 12):
            d(t0, st, KICK, 122)
        for st in (4, 12):
            d(t0, st, CLAP, 112)
        for st in (2, 6, 10, 14):
            s.note(BASS, t0 + st * S16, S16 * 0.85, ROOTS[idx], 108)
        for st in (0, 3, 6, 10, 12):
            for n in CHORDS[idx]:
                s.note(KEYS, t0 + st * S16, S16 * 0.9, n + 12, 90)
        pad(t0, CHORDS[idx], 74)
        if crash:
            d(t0, 0, CRASH, 118)
        if lead:
            s.prog(LEAD, 84)
            line = [[0, 2, 3, 4, 3, 2, 0, 2], [2, 3, 4, 5, 4, 3, 2, 3], [3, 4, 5, 6, 5, 4, 3, 2], [4, 3, 2, 3, 4, 5, 6, 7]][idx]
            for i, k in enumerate(line):
                s.note(LEAD, t0 + i * S8, S8 - 12, PENTA[k], 96)

    def trap(bar, t0, idx):
        s.prog(BASS, 38); s.prog(KEYS, 4); s.prog(ARP, 12); s.prog(PAD, 89)
        for st, v in ((0, 118), (7, 100), (10, 112)):
            d(t0, st, KICK, v)
        d(t0, 8, CLAP, 118); d(t0, 8, SNARE, 100)
        for st in (3, 14, 15):
            d(t0, st, RIM, 55)
        for st, dur in ((0, 6), (7, 3), (10, 6)):  # long 808-style notes
            s.note(BASS, t0 + st * S16, S16 * dur, ROOTS[idx] - 12 + 12 * (st == 7), 118)
        for st in (0, 6, 10):
            for n in CHORDS[idx]:
                s.note(KEYS, t0 + st * S16, S16 * 3, n + 12, 72)
        for i, st in enumerate((2, 5, 9, 12, 13)):
            s.note(ARP, t0 + st * S16, S16, CHORDS[idx][i % 3] + 24, 78)
        pad(t0, CHORDS[idx], 50)

    def funk(bar, t0, idx):
        s.prog(BASS, 36); s.prog(KEYS, 7); s.prog(LEAD, 61); s.prog(PAD, 48)
        for st in (0, 6, 10):
            d(t0, st, KICK, 112)
        for st in (4, 12):
            d(t0, st, SNARE, 112)
        for st in (7, 15):
            d(t0, st, SNARE, 42)  # ghost notes
        r = ROOTS[idx]
        for st, off, dur in ((0, 0, 2), (2, 12, 1), (3, 0, 1), (6, 7, 2), (8, 0, 2), (10, 12, 1), (11, 10, 1), (14, 7, 2)):
            s.note(BASS, t0 + st * S16, S16 * dur * 0.9, r + off, 108)
        for st in (2, 5, 7, 10, 13):
            for n in CHORDS[idx]:
                s.note(KEYS, t0 + st * S16, S16 * 0.7, n + 12, 82)
        for st in (3, 11):
            for n in CHORDS[idx]:
                s.note(LEAD, t0 + st * S16, S16, n + 12, 90)
        pad(t0, CHORDS[idx], 45)

    def night(bar, t0, idx):
        s.prog(BASS, 38); s.prog(ARP, 45); s.prog(PAD, 50); s.prog(KEYS, 4)
        duck(t0, 35)
        for st in (0, 4, 8, 12):
            d(t0, st, KICK, 104)
        d(t0, 12, RIM, 70); d(t0, 4, RIM, 60)
        d(t0, 15, SNARE, 45)
        s.note(BASS, t0, BAR - 20, ROOTS[idx] - 12, 112)
        arp = [CHORDS[idx][0], CHORDS[idx][1], CHORDS[idx][2], CHORDS[idx][1]] * 4
        for i, n in enumerate(arp):
            s.note(ARP, t0 + i * S16, S16 * 0.8, n + 24, 70 + (i % 4 == 0) * 18)
        pad(t0, CHORDS[idx], 70, dur=BAR - 10)

    def rock(bar, t0, idx):
        s.prog(GTR, 30); s.prog(BASS, 34); s.prog(PAD, 48)
        r = ROOTS[idx] + 12
        for st in (0, 3, 6, 8, 11, 14):
            for n in (r, r + 7, r + 12):
                s.note(GTR, t0 + st * S16, S16 * 2.2, n, 100)
        for i in range(8):
            s.note(BASS, t0 + i * S8, S8 - 20, ROOTS[idx], 104)
        for st in (0, 3, 8, 10):
            d(t0, st, KICK, 118)
        for st in (4, 12):
            d(t0, st, SNARE, 118)
        if bar % 2 == 0:
            d(t0, 0, CRASH, 112)
        if bar == 11:  # tom fill on the last beat
            for st, n in ((12, TOM_H), (13, TOM_M), (14, TOM_L), (15, TOM_L)):
                d(t0, st, n, 112)
        pad(t0, CHORDS[idx], 55, octave=12)

    def techno(bar, t0, idx):
        s.prog(BASS, 38); s.prog(KEYS, 81); s.prog(PAD, 89)
        duck(t0, 40)
        for st in (0, 4, 8, 12):
            d(t0, st, KICK, 124)
        for st in (4, 12):
            d(t0, st, CLAP, 108)
        for st in range(16):  # acid-style 16ths with octave jumps on accents
            up = 12 if st in (3, 7, 10, 15) else 0
            s.note(BASS, t0 + st * S16, S16 * 0.7, ROOTS[idx] + up, 112 if up else 96)
        for st in (2, 6, 10):
            for n in CHORDS[idx][:2]:
                s.note(KEYS, t0 + st * S16, S16 * 0.5, n + 24, 80)
        if bar == 13:
            s.prog(FX, 119); s.note(FX, t0, BAR, 60, 115)
            for st in range(8, 16):
                d(t0, st, SNARE, 50 + (st - 8) * 9)
        pad(t0, CHORDS[idx], 60)

    def breakdown(bar, t0, idx):
        s.prog(KEYS, 0); s.prog(STR, 48); s.prog(PAD, 89)
        for i, n in enumerate(CHORDS[idx] + [CHORDS[idx][1]]):
            for k in range(2):
                s.note(KEYS, t0 + (i * 2 + k) * S8, S8 - 10, n + 12 * (k + 1), 78)
        for n in CHORDS[idx]:
            s.note(STR, t0, BAR - 10, n + 12, 80)
        pad(t0, CHORDS[idx], 55)
        if bar == 15:
            for st in range(0, 14):  # snare roll that stops: one beat of near-silence before the drop
                d(t0, st, SNARE, 40 + st * 6)
            s.prog(FX, 119); s.note(FX, t0, BAR - S8, 60, 110)

    def halftime_orch(bar, t0, idx):
        s.prog(STR, 44); s.prog(LEAD, 61); s.prog(KEYS, 55); s.prog(BASS, 38)
        for n in CHORDS[idx]:
            s.note(KEYS, t0, S8, n + 12, 120)           # orchestral hit
            s.note(LEAD, t0 + S8 * 2, BAR - S8 * 2 - 20, n + 12, 88)
        for i in range(8):
            s.note(STR, t0 + i * S8, S8 - 15, ROOTS[idx] + 12 + (7 if i % 4 == 2 else 0), 84)
        d(t0, 0, KICK, 124); d(t0, 10, KICK, 108); d(t0, 8, SNARE, 120); d(t0, 8, CLAP, 100)
        d(t0, 0, CRASH, 100)
        s.note(BASS, t0, BAR - 30, ROOTS[idx] - 12, 112)
        if bar == 19:
            for st, n in ((8, TOM_H), (10, TOM_M), (12, TOM_L), (13, TOM_L), (14, SNARE), (15, SNARE)):
                d(t0, st, n, 100 + st)

    def finale(bar, t0, idx):
        edm(bar, t0, idx, lead=True, crash=(bar == 20))
        s.prog(STR, 48)
        for n in CHORDS[idx]:
            s.note(STR, t0, BAR - 10, n + 12, 78)
        for st in (0, 8):
            d(t0, st, TOM_L, 90)

    def ending(bar, t0, idx):
        s.prog(PAD, 48); s.prog(KEYS, 55); s.prog(STR, 48); s.prog(BASS, 38)
        reset(t0)
        for n in CHORDS[0]:
            for octv in (-12, 0, 12):
                s.note(KEYS, t0, BAR * 2, n + octv, 118)
            s.note(STR, t0, BAR * 3 - 30, n + 12, 90)
            s.note(PAD, t0, BAR * 3 - 30, n, 80)
        s.note(BASS, t0, BAR * 2, 24, 120)
        d(t0, 0, KICK, 124); d(t0, 0, CRASH, 124); d(t0, 0, TOM_L, 110)

    scenes = [
        (range(0, 2), intro, {}),
        (range(2, 4), edm, {"crash_first": True}),
        (range(4, 6), trap, {}),
        (range(6, 8), funk, {}),
        (range(8, 10), night, {}),
        (range(10, 12), rock, {}),
        (range(12, 14), techno, {}),
        (range(14, 16), breakdown, {}),
        (range(16, 18), lambda b, t, i: edm(b, t, i, lead=True, crash=(b == 16)), {}),
        (range(18, 20), halftime_orch, {}),
        (range(20, 22), finale, {}),
        (range(22, 23), ending, {}),
    ]
    for bars, fn, opts in scenes:
        for bar in bars:
            t0 = bar * BAR
            reset(t0)
            if fn is edm:
                fn(bar, t0, bar % 4, crash=(opts.get("crash_first") and bar == bars[0]))
            else:
                fn(bar, t0, bar % 4)
    return s


def render(song, soundfont, out):
    seconds = BARS * 4 * 60 / BPM
    with tempfile.TemporaryDirectory() as tmp:
        mid, wav = os.path.join(tmp, "song.mid"), os.path.join(tmp, "raw.wav")
        song.save(mid)
        subprocess.run(["fluidsynth", "-ni", "-g", "0.8", "-r", "48000", "-T", "wav", "-F", wav, soundfont, mid],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # exact length of the video + a 1.5 s fade; -14 LUFS is the usual level for social platforms
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-t", f"{seconds:.3f}",
                        "-af", f"afade=t=out:st={seconds - 1.5:.2f}:d=1.5,loudnorm=I=-14:TP=-1:LRA=11",
                        "-ar", "48000", "-codec:a", "libmp3lame", "-b:a", "160k", out], check=True)
    print(f"ok {out} ({seconds:.0f} s)")


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--soundfont", default=os.environ.get("SOUNDFONT", os.path.expanduser("~/.local/share/soundfonts/GeneralUser-GS.sf2")))
    ap.add_argument("--out", default=os.path.join(here, "..", "public", "music.mp3"))
    a = ap.parse_args()
    render(compose(), a.soundfont, a.out)
