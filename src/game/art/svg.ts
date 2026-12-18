import type { ElementType } from '../types';

const B = '#3b342c';
const SHADOW = '#4b3e2e';

const svg = (width: number, height: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;

export const toDataUri = (source: string): string =>
  `data:image/svg+xml;base64,${btoa(source)}`;

const eye = (x: number, y: number, rx = 8, ry = 11) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fffdf4" stroke="${B}" stroke-width="4"/>` +
  `<ellipse cx="${x + 1}" cy="${y + 1}" rx="${Math.max(3, rx * 0.38)}" ry="${Math.max(5, ry * 0.46)}" fill="${B}"/>` +
  `<circle cx="${x - 1}" cy="${y - 2}" r="1.8" fill="#fff"/>`;

const blush = (x: number, y: number, color = '#ef7f8f') =>
  `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="${color}" opacity=".8"/>`;

export function monsterSvg(id: string): string {
  const parts: Record<string, string> = {
    bulbasaur: `
      <ellipse cx="130" cy="222" rx="76" ry="12" fill="${SHADOW}" opacity=".18"/>
      <path d="M73 178c-8 15-6 35 5 48l20-7-4-33-21-8Z" fill="#4e9c78" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M173 178c8 15 6 35-5 48l-20-7 4-33 21-8Z" fill="#4e9c78" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M77 140c2-50 30-78 54-78 27 0 52 30 54 80 1 29-15 47-54 47-37 0-56-19-54-49Z" fill="#71c8a2" stroke="${B}" stroke-width="7"/>
      <path d="M91 113c-12-13-6-32 11-36 8-2 14 2 19 9" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M171 114c13-13 7-33-10-37-8-2-14 2-19 9" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M116 71c-8-28 6-50 29-50 24 0 35 25 24 49-7 15-47 17-53 1Z" fill="#4f9d68" stroke="${B}" stroke-width="7"/>
      <path d="M128 43c8 8 16 11 28 9" fill="none" stroke="#8bd08d" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="110" cy="138" rx="26" ry="12" fill="#67bd96" stroke="${B}" stroke-width="4"/>
      <ellipse cx="151" cy="138" rx="26" ry="12" fill="#67bd96" stroke="${B}" stroke-width="4"/>
      ${eye(109, 127, 9, 12)}${eye(151, 127, 9, 12)}
      <path d="M117 159c8 7 26 7 34-1" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M72 151c-11 3-16 13-11 22 4 7 15 7 22 1" fill="#71c8a2" stroke="${B}" stroke-width="6"/>
      <path d="M189 151c11 3 16 13 11 22-4 7-15 7-22 1" fill="#71c8a2" stroke="${B}" stroke-width="6"/>
    `,
    charmander: `
      <ellipse cx="124" cy="224" rx="75" ry="11" fill="${SHADOW}" opacity=".18"/>
      <path d="M90 174c-12 16-11 40 2 50l19-11-2-34-19-5Z" fill="#ee7b3c" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M158 174c12 16 11 40-2 50l-19-11 2-34 19-5Z" fill="#ee7b3c" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M91 117c2-52 24-82 49-82 26 0 47 34 47 87 0 31-18 49-48 49-31 0-50-20-48-54Z" fill="#f58c46" stroke="${B}" stroke-width="7"/>
      <path d="M118 89c5-24 33-30 46-6 8 14 0 31-10 39-12 10-40-13-36-33Z" fill="#ffc36b" opacity=".7"/>
      <path d="M112 151c3-23 14-37 27-37s24 15 27 38c2 18-11 31-27 31s-29-13-27-32Z" fill="#ffe3a4" stroke="${B}" stroke-width="4"/>
      ${eye(109, 112, 9, 12)}${eye(148, 112, 9, 12)}
      <path d="M117 137c8 5 21 5 29 0" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M73 145c-14 3-21 14-17 24 5 11 19 11 28 3" fill="#f58c46" stroke="${B}" stroke-width="6"/>
      <path d="M185 144c13 3 20 13 16 23-5 11-19 11-28 3" fill="#f58c46" stroke="${B}" stroke-width="6"/>
      <path d="M169 175c23 5 31 22 20 36-8 10-23 6-29-4" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/>
      <path d="M182 196c8-20 27-28 40-17 10 9 5 24-6 30-11 6-25 0-34-13Z" fill="#ffbd3d" stroke="${B}" stroke-width="6"/>
      <path d="M195 199c4-9 13-13 19-8 5 5 2 13-4 16-6 3-12 0-15-8Z" fill="#ff6b33"/>
    `,
    squirtle: `
      <ellipse cx="128" cy="225" rx="76" ry="11" fill="${SHADOW}" opacity=".18"/>
      <path d="M81 169c-13 13-14 34-3 49l21-7 1-34-19-8Z" fill="#65bfe2" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M174 169c13 13 14 34 3 49l-21-7-1-34 19-8Z" fill="#65bfe2" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M82 120c0-48 23-77 47-77 27 0 49 31 49 80 0 30-19 48-49 48s-47-19-47-51Z" fill="#70c8ea" stroke="${B}" stroke-width="7"/>
      <path d="M90 129c2-31 17-48 38-48s37 18 38 48c1 34-17 48-38 48s-39-14-38-48Z" fill="#d28b55" stroke="${B}" stroke-width="5"/>
      <path d="M107 102h41M102 120h53M101 140h55M108 159h46" stroke="#8e5739" stroke-width="4" stroke-linecap="round"/>
      <path d="M100 84c-9-16-1-32 15-35 14-2 26 8 26 23 0 15-16 25-41 12Z" fill="#8cdef4" stroke="${B}" stroke-width="6"/>
      ${eye(110, 110, 8, 11)}${eye(149, 110, 8, 11)}
      <path d="M116 134c8 6 24 6 32 0" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M69 144c-13 1-20 12-16 23 4 10 18 12 28 4" fill="#70c8ea" stroke="${B}" stroke-width="6"/>
      <path d="M188 144c13 1 20 12 16 23-4 10-18 12-28 4" fill="#70c8ea" stroke="${B}" stroke-width="6"/>
      <path d="M105 176c7 5 16 7 24 5l5 16h-29l0-21Z" fill="#ffe2a1" stroke="${B}" stroke-width="4"/>
    `,
    rattata: `
      <ellipse cx="125" cy="224" rx="74" ry="10" fill="${SHADOW}" opacity=".18"/>
      <path d="M176 166c34-7 55 8 44 29-9 17-34 12-38-2-3-11 3-18 12-22" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/>
      <path d="M76 168c-12 10-14 31-4 45l19-9 2-29-17-7Z" fill="#8e6bb8" stroke="${B}" stroke-width="6"/>
      <path d="M160 168c12 10 14 31 4 45l-19-9-2-29 17-7Z" fill="#8e6bb8" stroke="${B}" stroke-width="6"/>
      <path d="M77 126c0-43 22-71 51-71 30 0 52 29 52 74 0 31-20 49-52 49-30 0-51-18-51-52Z" fill="#9c78c7" stroke="${B}" stroke-width="7"/>
      <path d="M94 65 82 24c17-2 34 8 42 25" fill="#9c78c7" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M158 65 170 24c-17-2-34 8-42 25" fill="#9c78c7" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M102 54c10-2 18 3 24 12M158 54c-10-2-18 3-24 12" fill="none" stroke="#d8b8ef" stroke-width="5" stroke-linecap="round"/>
      ${eye(105, 118, 9, 12)}${eye(153, 118, 9, 12)}
      <path d="M119 145c8 5 21 5 29 0" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M112 153h12M142 153h12M114 159l-22-5M142 159l22-5" stroke="${B}" stroke-width="4" stroke-linecap="round"/>
      <path d="M77 148c-12 0-18 10-14 20 4 9 16 10 25 4" fill="#9c78c7" stroke="${B}" stroke-width="6"/>
      <path d="M178 148c12 0 18 10 14 20-4 9-16 10-25 4" fill="#9c78c7" stroke="${B}" stroke-width="6"/>
    `,
    pidgey: `
      <ellipse cx="126" cy="225" rx="70" ry="10" fill="${SHADOW}" opacity=".18"/>
      <path d="M72 159c-32-24-49-10-43 14 5 23 28 29 56 14" fill="#d9b078" stroke="${B}" stroke-width="7"/>
      <path d="M178 158c31-25 49-11 44 14-5 22-28 29-57 14" fill="#d9b078" stroke="${B}" stroke-width="7"/>
      <path d="M77 130c0-49 21-81 53-81 31 0 53 34 53 84 0 35-22 55-53 55-32 0-53-21-53-58Z" fill="#c89a62" stroke="${B}" stroke-width="7"/>
      <path d="M104 83c8-13 21-20 32-20 12 0 22 5 30 18-7 19-18 27-31 27-14 0-24-8-31-25Z" fill="#f2d39f" stroke="${B}" stroke-width="4"/>
      <path d="M113 56 91 32l37 5M155 56l22-25-38 5" fill="#c89a62" stroke="${B}" stroke-width="6" stroke-linejoin="round"/>
      ${eye(106, 112, 9, 12)}${eye(151, 112, 9, 12)}
      <path d="M123 131 140 146 123 153 106 146Z" fill="#efb74f" stroke="${B}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M85 147c10 11 24 16 42 16s32-5 43-16" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M94 184l-7 25M159 184l7 25" stroke="${B}" stroke-width="7" stroke-linecap="round"/>
    `,
    caterpie: `
      <ellipse cx="127" cy="225" rx="76" ry="10" fill="${SHADOW}" opacity=".18"/>
      <path d="M83 172c-26 1-40 17-30 32 9 13 29 8 38-8l-8-24Z" fill="#78ba45" stroke="${B}" stroke-width="6"/>
      <path d="M171 172c26 1 40 17 30 32-9 13-29 8-38-8l8-24Z" fill="#78ba45" stroke="${B}" stroke-width="6"/>
      <path d="M80 129c0-49 22-80 49-80 30 0 52 34 52 84 0 37-20 57-52 57-31 0-49-22-49-61Z" fill="#86c94e" stroke="${B}" stroke-width="7"/>
      <path d="M95 104c15-15 38-21 61-9M91 129c20-14 47-17 69-5M94 154c19-10 42-11 61-2" fill="none" stroke="#b5e77e" stroke-width="7" stroke-linecap="round"/>
      <path d="M111 64 94 35M145 64l17-29" stroke="${B}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="94" cy="34" r="7" fill="#e86b5e" stroke="${B}" stroke-width="4"/>
      <circle cx="162" cy="34" r="7" fill="#e86b5e" stroke="${B}" stroke-width="4"/>
      ${eye(107, 117, 9, 12)}${eye(149, 117, 9, 12)}
      <path d="M117 145c8 7 22 7 30 0" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="159" cy="159" r="6" fill="#f3d84b" stroke="${B}" stroke-width="3"/>
    `,
    pikachu: `
      <ellipse cx="127" cy="224" rx="72" ry="11" fill="${SHADOW}" opacity=".18"/>
      <path d="M77 166c-11 12-11 31-1 44l18-8 2-29-19-7Z" fill="#f4d33d" stroke="${B}" stroke-width="6"/>
      <path d="M171 166c11 12 11 31 1 44l-18-8-2-29 19-7Z" fill="#f4d33d" stroke="${B}" stroke-width="6"/>
      <path d="M76 126c0-49 23-79 53-79 31 0 52 32 52 81 0 35-20 55-52 55-31 0-53-21-53-57Z" fill="#f7d848" stroke="${B}" stroke-width="7"/>
      <path d="M99 62c-4-23 3-40 13-41 13-1 20 18 17 42M148 62c4-23-3-40-13-41-13-1-20 18-17 42" fill="#f7d848" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M100 35c3 7 7 12 12 15M155 35c-3 7-7 12-12 15" stroke="${B}" stroke-width="7" stroke-linecap="round"/>
      ${eye(106, 113, 9, 13)}${eye(151, 113, 9, 13)}
      ${blush(89, 138, '#eb5c52')}${blush(168, 138, '#eb5c52')}
      <path d="M119 135c8 9 18 9 26 0" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M72 150c-10-2-19 6-17 16 2 9 12 12 20 6" fill="#f7d848" stroke="${B}" stroke-width="6"/>
      <path d="M184 150c10-2 19 6 17 16-2 9-12 12-20 6" fill="#f7d848" stroke="${B}" stroke-width="6"/>
      <path d="M183 186h20l-15 22 19 2-33 31 10-26-18-3 17-26Z" fill="#f3c62f" stroke="${B}" stroke-width="5" stroke-linejoin="round"/>
    `,
    zubat: `
      <ellipse cx="128" cy="225" rx="70" ry="10" fill="${SHADOW}" opacity=".18"/>
      <path d="M82 125C47 87 22 113 35 152c10 29 37 33 62 13M174 125c35-38 60-12 47 27-10 29-37 33-62 13" fill="#756bb5" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M83 128C59 115 42 120 38 139c-2 13 9 22 26 18M173 128c24-13 41-8 45 11 2 13-9 22-26 18" fill="none" stroke="#a69bdf" stroke-width="5" stroke-linecap="round"/>
      <path d="M87 125c0-43 17-72 41-72 25 0 43 29 43 72 0 32-18 51-43 51-24 0-41-19-41-51Z" fill="#7f74c6" stroke="${B}" stroke-width="7"/>
      <path d="M101 57 90 27l29 17M157 57l11-30-29 17" fill="#7f74c6" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M105 111c8 7 16 7 24 0M130 111c8 7 16 7 24 0" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/>
      <path d="M113 136c10 10 24 10 34 0-3 19-12 27-17 27s-14-8-17-27Z" fill="#3a2948" stroke="${B}" stroke-width="4"/>
      <path d="M121 139v13M134 139v13" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    `,
    geodude: `
      <ellipse cx="129" cy="224" rx="70" ry="10" fill="${SHADOW}" opacity=".18"/>
      <path d="M73 139c-30-10-44 7-35 25 8 16 27 13 37-2M183 139c30-10 44 7 35 25-8 16-27 13-37-2" fill="#a8a39a" stroke="${B}" stroke-width="7"/>
      <path d="M78 129c0-49 22-80 51-80 31 0 52 34 52 83 0 37-19 57-52 57-32 0-51-22-51-60Z" fill="#b4afa4" stroke="${B}" stroke-width="8"/>
      <path d="M91 76c16-13 33-18 52-13 10 3 18 8 24 15" fill="none" stroke="#d8d3c6" stroke-width="8" stroke-linecap="round"/>
      ${eye(107, 112, 8, 11)}${eye(151, 112, 8, 11)}
      <path d="M114 144c10-7 25-7 34 0-4 17-11 23-17 23s-13-6-17-23Z" fill="#6e635d" stroke="${B}" stroke-width="4"/>
      <path d="M96 171 81 200M162 171l15 29" stroke="${B}" stroke-width="10" stroke-linecap="round"/>
    `,
    ekans: `
      <ellipse cx="128" cy="224" rx="77" ry="11" fill="${SHADOW}" opacity=".18"/>
      <path d="M61 208c-8-35 19-51 49-39 28 11 45-5 39-25-5-17-29-21-44-7-12 11-10 30 8 38 28 13 60-9 56-47-3-31-30-52-58-43" fill="none" stroke="${B}" stroke-width="28" stroke-linecap="round"/>
      <path d="M61 208c-8-35 19-51 49-39 28 11 45-5 39-25-5-17-29-21-44-7-12 11-10 30 8 38 28 13 60-9 56-47-3-31-30-52-58-43" fill="none" stroke="#a56dd6" stroke-width="18" stroke-linecap="round"/>
      <path d="M94 151c13-6 25-2 31 9" fill="none" stroke="#d6b5ef" stroke-width="4" stroke-linecap="round"/>
      <path d="M105 56c-20 2-35 22-30 42 5 17 23 25 39 16 16-9 19-29 8-43l-5-6 13-13-30 3 5 1Z" fill="#a56dd6" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      ${eye(96, 80, 7, 10)}${eye(122, 75, 7, 10)}
      <path d="M98 101c7 8 18 8 24-2" fill="none" stroke="${B}" stroke-width="4" stroke-linecap="round"/>
      <path d="M71 39 82 56M78 28 90 49" stroke="${B}" stroke-width="4" stroke-linecap="round"/>
    `,
    koffing: `
      <ellipse cx="128" cy="224" rx="70" ry="10" fill="${SHADOW}" opacity=".18"/>
      <path d="M76 125c-26 0-36 21-24 38 9 13 25 8 30-4M181 125c26 0 36 21 24 38-9 13-25 8-30-4" fill="#887ab5" stroke="${B}" stroke-width="7"/>
      <circle cx="129" cy="121" r="76" fill="#9e86c8" stroke="${B}" stroke-width="8"/>
      <path d="M72 112c9-14 22-24 38-30M174 141c-9 15-22 26-38 31" fill="none" stroke="#c6afe5" stroke-width="8" stroke-linecap="round"/>
      <circle cx="96" cy="79" r="13" fill="#78669e" stroke="${B}" stroke-width="4"/>
      <circle cx="161" cy="95" r="10" fill="#78669e" stroke="${B}" stroke-width="4"/>
      <circle cx="167" cy="161" r="14" fill="#78669e" stroke="${B}" stroke-width="4"/>
      <circle cx="91" cy="159" r="9" fill="#78669e" stroke="${B}" stroke-width="4"/>
      ${eye(108, 115, 7, 9)}${eye(150, 115, 7, 9)}
      <path d="M104 139c16 8 34 8 50 0-7 19-18 27-25 27s-18-8-25-27Z" fill="#3c2c47" stroke="${B}" stroke-width="4"/>
      <path d="M118 145v10M140 145v10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M100 70c4-8 11-12 19-12" stroke="#e1d2f6" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    `,
    onix: `
      <ellipse cx="128" cy="227" rx="86" ry="9" fill="${SHADOW}" opacity=".18"/>
      <path d="M60 210c-20-24 4-44 27-38 18 5 24 20 17 32-8 13-26 15-37 8" fill="#a49c90" stroke="${B}" stroke-width="7"/>
      <path d="M86 176c-11-25 17-43 37-30 16 10 16 29 5 38-12 10-30 6-36-3" fill="#b1a99c" stroke="${B}" stroke-width="7"/>
      <path d="M116 145c-2-27 28-41 44-24 12 13 6 33-7 39-14 7-29-2-32-11" fill="#a9a195" stroke="${B}" stroke-width="7"/>
      <path d="M145 117c-10-26 11-50 34-42 18 6 23 27 13 40-9 12-30 13-40 4" fill="#b5ada0" stroke="${B}" stroke-width="7"/>
      <path d="M153 77c-22-1-34-25-17-41 13-12 35-6 40 10 5 17-11 30-23 31Z" fill="#aaa296" stroke="${B}" stroke-width="7"/>
      <path d="M160 55c-19 1-32-17-21-33 8-12 27-12 36-1 9 12 2 29-8 33l-3 12 16 8-30 4 10-23Z" fill="#b7afa1" stroke="${B}" stroke-width="7" stroke-linejoin="round"/>
      ${eye(160, 48, 7, 10)}${eye(187, 49, 7, 10)}
      <path d="M169 68c9 3 17 1 23-4" fill="none" stroke="${B}" stroke-width="4" stroke-linecap="round"/>
      <path d="M83 188l-16-11M112 157l-16-9M142 127l-15-10" stroke="${B}" stroke-width="4" stroke-linecap="round"/>
    `
  };

  const content = parts[id] ?? parts.rattata;
  return svg(260, 260, `<g>${content}</g>`);
}

const trainerBody = (skin: string, jacket: string, pants: string, hair: string) => `
  <ellipse cx="32" cy="76" rx="20" ry="4" fill="${SHADOW}" opacity=".18"/>
  <path d="M20 70 15 45c0-4 3-7 7-7h20c4 0 7 3 7 7l-5 25H20Z" fill="${pants}" stroke="${B}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M16 48c0-9 7-16 16-16s16 7 16 16v15H16V48Z" fill="${jacket}" stroke="${B}" stroke-width="3"/>
  <circle cx="32" cy="27" r="13" fill="${skin}" stroke="${B}" stroke-width="3"/>
  <path d="M19 27c0-10 5-16 13-16 9 0 14 6 14 16-7-4-19-5-27 0Z" fill="${hair}" stroke="${B}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="27" cy="27" r="1.8" fill="${B}"/>
  <circle cx="37" cy="27" r="1.8" fill="${B}"/>
  <path d="M28 34c3 2 6 2 8 0" fill="none" stroke="${B}" stroke-width="2" stroke-linecap="round"/>
  <path d="M17 52 7 59M47 52l10 7" stroke="${B}" stroke-width="4" stroke-linecap="round"/>
`;

export function trainerSvg(sprite: string): string {
  const configs: Record<string, { skin: string; jacket: string; pants: string; hair: string; extra: string }> = {
    hero: { skin: '#f3c493', jacket: '#e84b45', pants: '#2d4f8f', hair: '#3b2a25', extra: '<path d="M18 24h28l-2-8H20l-2 8Z" fill="#e84b45" stroke="#3b342c" stroke-width="3"/><path d="M22 16c3-7 16-7 20 0" fill="#f7f0d6" stroke="#3b342c" stroke-width="3"/>' },
    oak: { skin: '#f0c195', jacket: '#f4f1e8', pants: '#7c5638', hair: '#8d8b84', extra: '<path d="M17 17c6-8 24-8 30 0" fill="none" stroke="#d7d5cf" stroke-width="5"/><path d="M24 42h16" stroke="#3b342c" stroke-width="2"/>' },
    mom: { skin: '#f5c6a3', jacket: '#e48da3', pants: '#7e5c83', hair: '#6d3a2b', extra: '<path d="M18 22c-2 15-1 23 4 26M46 22c2 15 1 23-4 26" fill="none" stroke="#6d3a2b" stroke-width="5"/><path d="M22 39c6 5 14 5 20 0" fill="none" stroke="#fff" stroke-width="3"/>' },
    blue: { skin: '#f1c092', jacket: '#6d56b4', pants: '#35305e', hair: '#8c5c2c', extra: '<path d="M19 25c4-10 22-10 26 0" fill="#8c5c2c" stroke="#3b342c" stroke-width="3"/><path d="M23 16c4-4 14-4 18 0" fill="#8c5c2c" stroke="#3b342c" stroke-width="3"/>' },
    youngster: { skin: '#efc092', jacket: '#4c9a67', pants: '#3b5788', hair: '#3e2a23', extra: '<path d="M18 21h28v5H18z" fill="#e5c34e" stroke="#3b342c" stroke-width="2"/>' },
    bugcatcher: { skin: '#efc092', jacket: '#8bbf4d', pants: '#66713b', hair: '#25201e', extra: '<path d="M16 19h32v5H16z" fill="#e2d56a" stroke="#3b342c" stroke-width="2"/><path d="M44 18c8-10 16-9 17 2" fill="none" stroke="#3b342c" stroke-width="3"/>' },
    rocket: { skin: '#e9bb8c', jacket: '#2b2b38', pants: '#1c1c26', hair: '#25202c', extra: '<path d="M18 19h28l-3-6H21l-3 6Z" fill="#2b2b38" stroke="#3b342c" stroke-width="2"/><path d="M22 42h20v9H22z" fill="#c33c4c" stroke="#3b342c" stroke-width="2"/><path d="M27 45h10" stroke="#fff" stroke-width="2"/>' },
    brock: { skin: '#d9a573', jacket: '#6b5136', pants: '#4b3828', hair: '#3d2a20', extra: '<path d="M18 20c4-13 24-13 28 0" fill="#3d2a20" stroke="#3b342c" stroke-width="3"/><path d="M21 37c7 4 15 4 22 0" fill="none" stroke="#3b342c" stroke-width="2"/><path d="M25 18h4M35 18h4" stroke="#3b342c" stroke-width="2"/>' },
    nurse: { skin: '#f5c6a3', jacket: '#f2a1b7', pants: '#f7f0e3', hair: '#d87f92', extra: '<path d="M19 20h26l-2-7H21l-2 7Z" fill="#fff7e8" stroke="#3b342c" stroke-width="2"/><path d="M32 7v10M27 12h10" stroke="#d85063" stroke-width="3"/>' },
    shopkeeper: { skin: '#efc092', jacket: '#5e8ec6', pants: '#395578', hair: '#33241f', extra: '<path d="M20 19h24l-2-6H22l-2 6Z" fill="#e4d5a8" stroke="#3b342c" stroke-width="2"/>' },
    girl: { skin: '#f5c6a3', jacket: '#e7a64c', pants: '#7a5a99', hair: '#56372b', extra: '<path d="M18 21c-2 14 0 24 4 27M46 21c2 14 0 24-4 27" fill="none" stroke="#56372b" stroke-width="5"/><path d="M22 39c6 4 14 4 20 0" fill="none" stroke="#fff" stroke-width="3"/>' },
    sign: { skin: '#c9b08a', jacket: '#d9c29d', pants: '#8c6c45', hair: '#8c6c45', extra: '' }
  };
  const c = configs[sprite] ?? configs.youngster;
  if (sprite === 'sign') {
    return svg(64, 80, `
      <ellipse cx="32" cy="76" rx="20" ry="4" fill="${SHADOW}" opacity=".18"/>
      <path d="M29 75V43M35 75V43" stroke="#6e4f32" stroke-width="6" stroke-linecap="round"/>
      <path d="M9 21h46v28H9z" fill="#d9bd87" stroke="${B}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M16 30h32M16 38h24" stroke="#6e4f32" stroke-width="3" stroke-linecap="round"/>
    `);
  }
  return svg(64, 80, `<g>${trainerBody(c.skin, c.jacket, c.pants, c.hair)}${c.extra}</g>`);
}

export function elementIcon(type: ElementType): string {
  const icons: Record<ElementType, string> = {
    normal: '●',
    fire: '▲',
    water: '◆',
    electric: 'ϟ',
    grass: '❧',
    ice: '❄',
    fighting: '✕',
    poison: '☣',
    ground: '▰',
    flying: '⌁',
    psychic: '◎',
    bug: '✣',
    rock: '⬟',
    ghost: '☾',
    dragon: '♢',
    dark: '◐',
    steel: '⬢',
    fairy: '✦'
  };
  return icons[type];
}
