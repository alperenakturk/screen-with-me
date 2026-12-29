// Writes apps/web/public/app-notices.txt, the licences of the work by others inside the app. Needs the app's development
// server (`npx expo start --port 8081`; PORT=… for another one), because only a bundle knows what is really in it.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const LINE = '-'.repeat(114);
/** In the app's Android part, not in the bundle. The names come from the finished file (META-INF/*.version, lib/*.so). */
const ANDROID = `Android libraries under the Apache License, Version 2.0 (its text is below):

- AndroidX (activity, annotation, appcompat, autofill, biometric, browser, cardview, coordinatorlayout, core, customview,
  documentfile, drawerlayout, dynamicanimation, emoji2, fragment, graphics, lifecycle, loader, profileinstaller,
  recyclerview, savedstate, startup, swiperefreshlayout, tracing, transition, vectordrawable, viewpager, webkit, window)
  and Material Components for Android, Copyright The Android Open Source Project
- Kotlin and kotlinx.coroutines, Copyright JetBrains s.r.o. and Kotlin Programming Language contributors
- OkHttp and Okio, Copyright Square, Inc. (OkHttp carries the Public Suffix List, https://publicsuffix.org/, under the
  Mozilla Public License, v. 2.0)
- zstd-kmp, Copyright Square, Inc.
- fbjni and SoLoader, Copyright Meta Platforms, Inc. and affiliates
- JSR-305 annotations and javax.inject
- Abseil, Copyright The Abseil Authors, and BoringSSL, Copyright The BoringSSL Authors and The OpenSSL Project Authors (both
  inside WebRTC)

Under the MIT License, the same words as React Native's below: Hermes, Fresco, Yoga and Infer's annotations, Copyright
Meta Platforms, Inc. and affiliates; giflib, Copyright Eric S. Raymond. SQLite is in the public domain.

Under the BSD 3-Clause License: libwebp, Copyright 2010 Google Inc.; Zstandard, Copyright Meta Platforms, Inc. and
affiliates; Bolts, Copyright Meta Platforms, Inc. and affiliates; WebRTC, Copyright (c) 2011, The WebRTC project authors,
built by Jitsi, and inside it Opus, Copyright 2001-2023 Xiph.Org, Skype Limited, Octasic, Jean-Marc Valin and others; libvpx,
Copyright (c) 2010, The WebM Project authors; libyuv, Copyright 2011 The LibYuv Project Authors; libSRTP, Copyright (c)
2001-2017 Cisco Systems, Inc. All rights reserved. The same without condition (3), the BSD 2-Clause License, for two more parts of
WebRTC: libaom, Copyright (c) 2016, Alliance for Open Media, and dav1d, Copyright (c) 2018-2026, VideoLAN and dav1d authors.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
following conditions are met: (1) Redistributions of source code must retain the above copyright notice, this list of
conditions and the following disclaimer. (2) Redistributions in binary form must reproduce the above copyright notice,
this list of conditions and the following disclaimer in the documentation and/or other materials provided with the
distribution. (3) Neither the name of the copyright holder nor the names of its contributors may be used to endorse or
promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

Fonts under the SIL Open Font License, Version 1.1:
- Atkinson Hyperlegible Next, Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors: /fonts/OFL-atkinson-hyperlegible-next.txt
- Bricolage Grotesque, Copyright 2022 The Bricolage Grotesque Project Authors: /fonts/OFL-bricolage-grotesque.txt
- Figtree, Copyright 2022 The Figtree Project Authors: /fonts/OFL-figtree.txt
- Fraunces, Copyright 2018 The Fraunces Project Authors: /fonts/OFL-fraunces.txt
- Lexend, Copyright 2018 The Lexend Project Authors, with Reserved Font Name "RevReading Lexend": /fonts/OFL-lexend.txt
- Manrope, Copyright 2018 The Manrope Project Authors: /fonts/OFL-manrope.txt
- Nunito, Copyright 2014 The Nunito Project Authors: /fonts/OFL-nunito.txt
- Plus Jakarta Sans, Copyright 2020 The Plus Jakarta Sans Project Authors: /fonts/OFL-plus-jakarta-sans.txt`;

/** The packages whose files are in a bundle, from its source map. */
export function packagesIn(map) {
  const found = new Set();
  for (const one of map.sections ? map.sections.map((section) => section.map) : [map]) for (const source of one.sources ?? []) {
    const path = source.replaceAll('\\', '/');
    const at = path.lastIndexOf('node_modules/');
    if (at < 0) continue;
    const [first, second] = path.slice(at + 13).split('/');
    found.add(first.startsWith('@') ? `${first}/${second}` : first);
  }
  return [...found].sort();
}

/** The page: who shares a licence word for word stands under one copy of it. */
export function notices(packages, rest) {
  const groups = new Map();
  for (const { name, version, licence, text } of packages) {
    if (!text) throw new Error(`no licence text for ${name}: add it by hand`);
    const words = text.replaceAll('\r\n', '\n').trim();
    groups.set(words, [...(groups.get(words) ?? []), `- ${name} ${version} (${licence})`]);
  }
  return [
    `Work by others in the Moviemigo app\n===================================\n\nAll rights in Moviemigo itself are reserved (see /terms.html). It is built with the following work of others, with thanks. What the\nwebsite uses is in /third-party-notices.txt.`,
    rest,
    ...[...groups].map(([words, names]) => `${names.join('\n')}\n\n${words}`),
  ].join(`\n\n${LINE}\n\n`) + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const from = (file) => new URL(file, import.meta.url);
  const port = process.env.PORT ?? '8081';
  const answer = await fetch(`http://localhost:${port}/node_modules/expo-router/entry.map?platform=android&dev=false&minify=false&transform.routerRoot=src%2Fapp&transform.engine=hermes`);
  if (!answer.ok) throw new Error(`the development server on port ${port} says ${answer.status}`);
  const direct = Object.keys(JSON.parse(readFileSync(from('../package.json'), 'utf8')).dependencies).filter((name) => name !== '@swm/shared' && name !== 'expo-build-properties');
  const names = [...new Set([...packagesIn(await answer.json()), ...direct])].sort();
  const paths = Object.keys(JSON.parse(readFileSync(from('../package-lock.json'), 'utf8')).packages);
  const packages = names.map((name) => {
    const folder = paths.filter((path) => path.endsWith(`node_modules/${name}`)).sort((a, b) => a.length - b.length)[0];
    const at = (file) => readFileSync(from(`../${folder}/${file}`), 'utf8');
    const { version, license, author } = JSON.parse(at('package.json'));
    const file = readdirSync(from(`../${folder}`)).find((one) => /^licen[sc]e/i.test(one));
    // Parts of one project carry the project's licence, which lies only beside its main package.
    const project = name.startsWith('@react-native/') ? 'react-native' : /^(@expo\/|expo-)/.test(name) ? 'expo' : null;
    const mit = readFileSync(from(`../node_modules/${project ?? 'react'}/LICENSE`), 'utf8');
    // One that names the licence and its author but brings no text gets the usual words with that name.
    const byName = () => mit.replace(/Copyright.*/, `Copyright (c) ${String(author?.name ?? author).split('<')[0].trim()}`);
    return { name, version, licence: license, text: file ? at(file) : license !== 'MIT' ? null : project ? mit : author ? byName() : null };
  });
  const apache = readFileSync(from('../node_modules/typescript/LICENSE.txt'), 'utf8');
  writeFileSync(from('../../web/public/app-notices.txt'), notices([...packages, { name: 'Android libraries above', version: '', licence: 'Apache-2.0', text: apache }], ANDROID));
  console.log(`${packages.length} packages`);
}
