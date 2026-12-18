const titleIllustrationSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <defs>
    <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f5dba0"/>
      <stop offset=".24" stop-color="#f9e2b5"/>
      <stop offset=".46" stop-color="#f4c79c"/>
      <stop offset=".63" stop-color="#c9d9c7"/>
      <stop offset=".82" stop-color="#9acbc7"/>
      <stop offset="1" stop-color="#78b6bd"/>
    </linearGradient>
    <radialGradient id="skyCool" cx=".15" cy=".05" r=".72">
      <stop offset="0" stop-color="#bfe4d1" stop-opacity=".65"/>
      <stop offset=".55" stop-color="#d7e8c9" stop-opacity=".22"/>
      <stop offset="1" stop-color="#f7dfae" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="skyWarm" x1=".5" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#f6c67e" stop-opacity=".3"/>
      <stop offset="1" stop-color="#f3b57f" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="sunHalo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff8d8" stop-opacity=".95"/>
      <stop offset=".25" stop-color="#ffeeb0" stop-opacity=".65"/>
      <stop offset=".55" stop-color="#ffd48a" stop-opacity=".25"/>
      <stop offset="1" stop-color="#ffc27b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sunHaloInner" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fffbe6" stop-opacity=".9"/>
      <stop offset=".55" stop-color="#ffe9a4" stop-opacity=".36"/>
      <stop offset="1" stop-color="#ffd27f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sunDisc" cx=".42" cy=".38" r=".62">
      <stop offset="0" stop-color="#fffce9"/>
      <stop offset=".62" stop-color="#ffe7a0"/>
      <stop offset="1" stop-color="#f3bd66"/>
    </radialGradient>
    <linearGradient id="rayFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff4c9" stop-opacity=".58"/>
      <stop offset="1" stop-color="#fff0bc" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="cloudCream" x1=".5" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#fff9e9"/>
      <stop offset=".62" stop-color="#f8e6c3"/>
      <stop offset="1" stop-color="#d9c7b0"/>
    </linearGradient>
    <linearGradient id="cloudGold" x1=".5" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#fff3ce"/>
      <stop offset=".55" stop-color="#f2d2a5"/>
      <stop offset="1" stop-color="#c8b3a0" stop-opacity=".85"/>
    </linearGradient>
    <linearGradient id="mistCream" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff8e7" stop-opacity="0"/>
      <stop offset=".24" stop-color="#fff8e7" stop-opacity=".62"/>
      <stop offset=".72" stop-color="#fff4df" stop-opacity=".5"/>
      <stop offset="1" stop-color="#fff4df" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="farMountain" x1=".5" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#95bfbb"/>
      <stop offset=".58" stop-color="#79a9a8"/>
      <stop offset="1" stop-color="#6b999b"/>
    </linearGradient>
    <linearGradient id="midMountain" x1=".5" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#80aa95"/>
      <stop offset=".62" stop-color="#5d8e86"/>
      <stop offset="1" stop-color="#497a75"/>
    </linearGradient>
    <linearGradient id="seaWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b6e2d6"/>
      <stop offset=".11" stop-color="#8bcec8"/>
      <stop offset=".36" stop-color="#61aeb6"/>
      <stop offset=".72" stop-color="#438995"/>
      <stop offset="1" stop-color="#347481"/>
    </linearGradient>
    <linearGradient id="seaShallow" x1="0" y1="0" x2="1" y2=".2">
      <stop offset="0" stop-color="#a9dfcf"/>
      <stop offset=".48" stop-color="#7ac7ba"/>
      <stop offset="1" stop-color="#5bb0ad"/>
    </linearGradient>
    <linearGradient id="sunPath" x1=".5" y1="0" x2=".5" y2="1">
      <stop offset="0" stop-color="#fff4bd" stop-opacity=".62"/>
      <stop offset=".45" stop-color="#ffe59a" stop-opacity=".26"/>
      <stop offset="1" stop-color="#ffd584" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="hillBack" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#9dbb82"/>
      <stop offset=".55" stop-color="#79a374"/>
      <stop offset="1" stop-color="#5d8968"/>
    </linearGradient>
    <linearGradient id="hillMid" x1=".25" y1="0" x2=".75" y2="1">
      <stop offset="0" stop-color="#8eb077"/>
      <stop offset=".55" stop-color="#68966b"/>
      <stop offset="1" stop-color="#49785e"/>
    </linearGradient>
    <linearGradient id="hillFront" x1=".3" y1="0" x2=".7" y2="1">
      <stop offset="0" stop-color="#749f68"/>
      <stop offset=".58" stop-color="#4f805f"/>
      <stop offset="1" stop-color="#356353"/>
    </linearGradient>
    <linearGradient id="grassLight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b6cc82"/>
      <stop offset="1" stop-color="#71996a"/>
    </linearGradient>
    <linearGradient id="sandGrad" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#f7dda3"/>
      <stop offset=".5" stop-color="#e9c27f"/>
      <stop offset="1" stop-color="#ca9b60"/>
    </linearGradient>
    <linearGradient id="sandWet" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#bd8f57"/>
      <stop offset="1" stop-color="#d8ae70"/>
    </linearGradient>
    <linearGradient id="pathGrad" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#f0d6a0"/>
      <stop offset=".48" stop-color="#dbb77d"/>
      <stop offset="1" stop-color="#bd915e"/>
    </linearGradient>
    <linearGradient id="streamGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a9ddd0"/>
      <stop offset=".5" stop-color="#69bdc0"/>
      <stop offset="1" stop-color="#3f8e9b"/>
    </linearGradient>
    <linearGradient id="wallCream" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff2d4"/>
      <stop offset=".58" stop-color="#efdcb6"/>
      <stop offset="1" stop-color="#cfb48d"/>
    </linearGradient>
    <linearGradient id="wallPeach" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe5c3"/>
      <stop offset=".62" stop-color="#e9c59c"/>
      <stop offset="1" stop-color="#c79f7b"/>
    </linearGradient>
    <linearGradient id="wallShade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#d3bb94"/>
      <stop offset="1" stop-color="#a98f70"/>
    </linearGradient>
    <linearGradient id="stoneGrad" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#eadcba"/>
      <stop offset=".55" stop-color="#cbbb97"/>
      <stop offset="1" stop-color="#9d8a6d"/>
    </linearGradient>
    <linearGradient id="stoneDark" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#ad9d80"/>
      <stop offset="1" stop-color="#776955"/>
    </linearGradient>
    <linearGradient id="lighthouseCream" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff6dd"/>
      <stop offset=".48" stop-color="#f2dfb8"/>
      <stop offset="1" stop-color="#c2aa8a"/>
    </linearGradient>
    <linearGradient id="lighthouseRed" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e5896e"/>
      <stop offset=".46" stop-color="#c86150"/>
      <stop offset="1" stop-color="#934540"/>
    </linearGradient>
    <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#bd8b5a"/>
      <stop offset=".52" stop-color="#926746"/>
      <stop offset="1" stop-color="#684832"/>
    </linearGradient>
    <linearGradient id="foliageLight" x1=".15" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#c4d98b"/>
      <stop offset=".42" stop-color="#8fb976"/>
      <stop offset="1" stop-color="#5f9165"/>
    </linearGradient>
    <linearGradient id="foliageMid" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#8fb777"/>
      <stop offset=".54" stop-color="#5f9267"/>
      <stop offset="1" stop-color="#396a58"/>
    </linearGradient>
    <linearGradient id="foliageDark" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#588667"/>
      <stop offset=".6" stop-color="#3a6858"/>
      <stop offset="1" stop-color="#264d48"/>
    </linearGradient>
    <linearGradient id="palmGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#97bc74"/>
      <stop offset=".55" stop-color="#5f946a"/>
      <stop offset="1" stop-color="#356556"/>
    </linearGradient>
    <linearGradient id="woodGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#c4905b"/>
      <stop offset=".55" stop-color="#986a43"/>
      <stop offset="1" stop-color="#6f4c34"/>
    </linearGradient>
    <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff0b1"/>
      <stop offset=".45" stop-color="#e4bd63"/>
      <stop offset="1" stop-color="#9f6f32"/>
    </linearGradient>
    <radialGradient id="glassGrad" cx=".36" cy=".3" r=".75">
      <stop offset="0" stop-color="#fffbe2"/>
      <stop offset=".42" stop-color="#ffe59a"/>
      <stop offset="1" stop-color="#e4a546"/>
    </radialGradient>
    <radialGradient id="windowBloom" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffd77a" stop-opacity=".55"/>
      <stop offset=".55" stop-color="#ffc762" stop-opacity=".22"/>
      <stop offset="1" stop-color="#ffb74e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lampHalo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff3b7" stop-opacity=".82"/>
      <stop offset=".44" stop-color="#ffd77c" stop-opacity=".34"/>
      <stop offset="1" stop-color="#ffc268" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="smokeGrad" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#f5ead3" stop-opacity=".62"/>
      <stop offset=".6" stop-color="#fff7e8" stop-opacity=".34"/>
      <stop offset="1" stop-color="#fff8eb" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff2b0" stop-opacity=".42"/>
      <stop offset="1" stop-color="#ffeaa2" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="vignette" cx=".54" cy=".46" r=".72">
      <stop offset=".5" stop-color="#392c22" stop-opacity="0"/>
      <stop offset=".82" stop-color="#392c22" stop-opacity=".12"/>
      <stop offset="1" stop-color="#2e241d" stop-opacity=".32"/>
    </radialGradient>
    <linearGradient id="bottomShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#263f3a" stop-opacity="0"/>
      <stop offset="1" stop-color="#233c36" stop-opacity=".3"/>
    </linearGradient>
    <linearGradient id="sandShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6c4e38" stop-opacity="0"/>
      <stop offset="1" stop-color="#6c4e38" stop-opacity=".25"/>
    </linearGradient>
    <linearGradient id="smokeSway" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#f2e3c6" stop-opacity=".5"/>
      <stop offset="1" stop-color="#fff7e8" stop-opacity="0"/>
    </linearGradient>

    <pattern id="tileTerracotta" width="26" height="18" patternUnits="userSpaceOnUse">
      <rect width="26" height="18" fill="#c87359"/>
      <path d="M0 17Q6.5 9 13 17Q19.5 9 26 17V18H0Z" fill="#9c4d42" opacity=".58"/>
      <path d="M0 8Q6.5 0 13 8Q19.5 0 26 8" fill="none" stroke="#7c4138" stroke-width="1.4" opacity=".74"/>
      <path d="M0 0V8M13 0V8M26 0V8" stroke="#8f493d" stroke-width="1" opacity=".5"/>
      <path d="M4 11Q6.5 9 9 11M17 11Q19.5 9 22 11" fill="none" stroke="#f2b494" stroke-width="1.1" opacity=".58"/>
    </pattern>
    <pattern id="tileSeafoam" width="24" height="17" patternUnits="userSpaceOnUse">
      <rect width="24" height="17" fill="#6d9ea5"/>
      <path d="M0 16Q6 8 12 16Q18 8 24 16V17H0Z" fill="#416e78" opacity=".58"/>
      <path d="M0 8Q6 0 12 8Q18 0 24 8" fill="none" stroke="#345d68" stroke-width="1.35" opacity=".72"/>
      <path d="M0 0V8M12 0V8M24 0V8" stroke="#3f6973" stroke-width="1" opacity=".46"/>
      <path d="M4 11Q6 9 8 11M16 11Q18 9 20 11" fill="none" stroke="#c4ded9" stroke-width="1.1" opacity=".58"/>
    </pattern>
    <pattern id="tileMoss" width="24" height="17" patternUnits="userSpaceOnUse">
      <rect width="24" height="17" fill="#879d68"/>
      <path d="M0 16Q6 8 12 16Q18 8 24 16V17H0Z" fill="#56714e" opacity=".58"/>
      <path d="M0 8Q6 0 12 8Q18 0 24 8" fill="none" stroke="#486243" stroke-width="1.35" opacity=".7"/>
      <path d="M4 11Q6 9 8 11M16 11Q18 9 20 11" fill="none" stroke="#d5d596" stroke-width="1.1" opacity=".55"/>
    </pattern>
    <pattern id="stuccoMarks" width="36" height="32" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#6a503b" stroke-width="1.05" opacity=".2" stroke-linecap="round">
        <path d="M5 7q5 -3 10 0M19 20q4 2 8 0M3 25h6M24 6q3 -2 6 0M12 13h5"/>
      </g>
      <g fill="#6a503b" opacity=".18">
        <circle cx="13" cy="16" r="1"/><circle cx="30" cy="27" r=".9"/><circle cx="22" cy="12" r=".75"/>
      </g>
    </pattern>
    <pattern id="paperGrain" width="180" height="180" patternUnits="userSpaceOnUse">
      <g fill="#5d4935" opacity=".15">
        <circle cx="12" cy="18" r="1.1"/><circle cx="47" cy="9" r=".8"/><circle cx="83" cy="27" r="1.25"/>
        <circle cx="126" cy="14" r=".9"/><circle cx="163" cy="34" r="1.1"/><circle cx="29" cy="52" r="1"/>
        <circle cx="66" cy="61" r=".75"/><circle cx="104" cy="46" r="1.2"/><circle cx="147" cy="69" r=".85"/>
        <circle cx="16" cy="94" r=".9"/><circle cx="53" cy="109" r="1.15"/><circle cx="91" cy="87" r=".8"/>
        <circle cx="132" cy="103" r="1.05"/><circle cx="170" cy="96" r=".75"/><circle cx="34" cy="141" r="1.2"/>
        <circle cx="74" cy="153" r=".85"/><circle cx="112" cy="132" r="1.05"/><circle cx="151" cy="158" r=".95"/>
        <circle cx="173" cy="174" r=".8"/><circle cx="8" cy="167" r=".75"/>
      </g>
      <g fill="#fff8e8" opacity=".24">
        <circle cx="22" cy="34" r=".9"/><circle cx="58" cy="22" r="1"/><circle cx="97" cy="12" r=".8"/>
        <circle cx="139" cy="38" r="1.1"/><circle cx="44" cy="76" r=".85"/><circle cx="122" cy="79" r="1"/>
        <circle cx="81" cy="119" r=".9"/><circle cx="27" cy="125" r="1"/><circle cx="160" cy="124" r=".8"/>
        <circle cx="63" cy="169" r=".8"/><circle cx="137" cy="143" r="1.05"/>
      </g>
      <g fill="none" stroke="#4f3d2d" stroke-width=".85" opacity=".13" stroke-linecap="round">
        <path d="M19 78l11 -4M93 30l9 5M60 128l12 -5M143 117l10 -4M110 164l12 -4M5 45l7 -3"/>
        <path d="M153 52l9 3M33 104l8 4M98 76l10 4M42 156l9 -3M124 9l7 3"/>
      </g>
      <g fill="none" stroke="#fff5da" stroke-width="1.1" opacity=".13" stroke-linecap="round">
        <path d="M72 84q9 -5 18 0M14 150q10 -4 20 -1M135 64q8 -3 16 0M82 173q7 -3 14 0"/>
      </g>
    </pattern>
    <g id="windowWarm">
      <circle r="29" fill="url(#windowBloom)"/>
      <path d="M-11 13V-9C-11 -18 11 -18 11 -9V13Z" fill="url(#glassGrad)" stroke="#654532" stroke-width="2.8"/>
      <path d="M0 -17V13M-11 -2H11" fill="none" stroke="#654532" stroke-width="1.8"/>
      <path d="M-15 15H15" stroke="#7c5a3f" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M-8 -10C-6 -14 -2 -15 2 -15" fill="none" stroke="#fffbe0" stroke-width="1.8" stroke-linecap="round" opacity=".86"/>
    </g>
    <g id="windowSquare">
      <circle r="28" fill="url(#windowBloom)"/>
      <rect x="-11" y="-13" width="22" height="26" rx="3" fill="url(#glassGrad)" stroke="#654532" stroke-width="2.8"/>
      <path d="M0 -13V13M-11 0H11" fill="none" stroke="#654532" stroke-width="1.8"/>
      <path d="M-15 15H15" stroke="#7c5a3f" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M-7 -9H-2" stroke="#fff9d5" stroke-width="1.9" stroke-linecap="round" opacity=".85"/>
    </g>
    <g id="windowRound">
      <circle r="28" fill="url(#windowBloom)"/>
      <circle r="12" fill="url(#glassGrad)" stroke="#654532" stroke-width="2.8"/>
      <path d="M-12 0H12M0 -12V12" fill="none" stroke="#654532" stroke-width="1.8"/>
      <path d="M-11 15H11" stroke="#7c5a3f" stroke-width="3.3" stroke-linecap="round"/>
      <path d="M-6 -7Q-3 -10 1 -10" fill="none" stroke="#fffbe0" stroke-width="1.7" stroke-linecap="round" opacity=".8"/>
    </g>
    <g id="flowerBox">
      <path d="M-20 -2Q0 4 20 -2L18 9Q0 13 -18 9Z" fill="url(#woodGrad)" stroke="#5d432e" stroke-width="2.2"/>
      <g fill="#5d8d61" stroke="#3f654e" stroke-width="1">
        <ellipse cx="-13" cy="-4" rx="6" ry="4"/><ellipse cx="0" cy="-5" rx="7" ry="4"/><ellipse cx="13" cy="-4" rx="6" ry="4"/>
        <path d="M-16 6Q-22 12 -25 17Q-17 15 -13 9Z"/><path d="M15 6Q21 13 23 18Q16 15 12 9Z"/>
      </g>
      <g fill="#e47b61" stroke="#8b4d3c" stroke-width="1">
        <circle cx="-11" cy="-10" r="3.2"/><circle cx="2" cy="-12" r="3.5"/><circle cx="12" cy="-9" r="3"/>
      </g>
      <g fill="#fff3bf"><circle cx="-4" cy="-8" r="2.2"/><circle cx="8" cy="-14" r="2"/><circle cx="-17" cy="-7" r="1.8"/></g>
    </g>
    <g id="daisy">
      <g fill="#fff8e2" stroke="#9f815b" stroke-width="1.4">
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(45)"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(90)"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(135)"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(180)"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(225)"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(270)"/>
        <ellipse cx="0" cy="-8" rx="4.2" ry="6.5" transform="rotate(315)"/>
      </g>
      <circle r="4.1" fill="#e9b44b" stroke="#8d652f" stroke-width="1.5"/>
      <circle cx="-1.4" cy="-1.5" r="1.2" fill="#fff2b0"/>
    </g>
    <g id="poppy">
      <g fill="#e97659" stroke="#934a3c" stroke-width="1.5">
        <path d="M0 0C-12 -3 -15 -15 -5 -18C1 -22 10 -18 11 -10C18 -5 12 6 2 4Z"/>
        <path d="M0 0C-8 -10 -2 -21 6 -16C15 -17 20 -8 14 -2C14 7 3 9 0 0Z" fill="#ef8a64"/>
      </g>
      <circle cx="1" cy="-7" r="4.2" fill="#573b32" stroke="#352725" stroke-width="1.2"/>
      <circle cx="-1" cy="-8" r="1.2" fill="#f8d889"/>
      <path d="M0 3Q8 13 3 21M-2 7Q-10 13 -9 19" fill="none" stroke="#4f7b57" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g id="bluebell">
      <path d="M0 4C-3 -8 -8 -16 -13 -23M1 4C2 -10 5 -19 8 -27M2 3C9 -8 14 -14 20 -19" fill="none" stroke="#4e7959" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-18 -21C-16 -28 -9 -27 -7 -21L-12 -14Z" fill="#82afc2" stroke="#456b7b" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M4 -26C8 -32 15 -29 15 -22L9 -17Z" fill="#78a6bc" stroke="#456b7b" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M14 -19C20 -24 26 -20 24 -14L18 -11Z" fill="#8eb9c8" stroke="#456b7b" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M-11 7Q-18 2 -21 8Q-15 13 -9 9ZM3 6Q8 0 13 5Q9 11 4 9Z" fill="#649169" stroke="#3d624b" stroke-width="1.3"/>
    </g>
    <g id="grassTuft">
      <path d="M0 0C-8 -11 -16 -17 -25 -20C-15 -14 -9 -8 -4 0Z" fill="#476f56"/>
      <path d="M-2 0C-10 -19 -13 -28 -19 -38C-8 -28 -3 -16 1 -3Z" fill="#5d8c63"/>
      <path d="M0 0C0 -17 2 -30 7 -43C7 -28 5 -13 4 0Z" fill="#78a36f"/>
      <path d="M4 0C9 -16 15 -26 23 -34C16 -22 11 -10 8 0Z" fill="#56845e"/>
      <path d="M7 0C15 -11 22 -16 30 -19C20 -12 14 -5 10 1Z" fill="#416a55"/>
      <path d="M-4 -3C-6 -17 -4 -27 0 -36C1 -23 -1 -11 1 0Z" fill="#90b37e" opacity=".65"/>
    </g>
    <g id="shell">
      <path d="M0 0C-13 -2 -16 -12 -10 -19C-4 -25 4 -25 10 -19C16 -12 13 -2 0 0Z" fill="#ffe9ca" stroke="#9a7456" stroke-width="2"/>
      <path d="M0 -2V-21M-5 -2L-10 -17M5 -2L10 -17M-8 -4L-14 -12M8 -4L14 -12" fill="none" stroke="#c99873" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M-3 -19Q0 -22 3 -19" fill="none" stroke="#fff7e7" stroke-width="1.4" stroke-linecap="round"/>
    </g>
    <g id="sparkle">
      <path d="M0 -8Q1 -1 8 0Q1 1 0 8Q-1 1 -8 0Q-1 -1 0 -8Z" fill="#fff3b5" stroke="#d5a44b" stroke-width="1"/>
    </g>
    <g id="pathLantern">
      <ellipse cx="0" cy="2" rx="17" ry="5" fill="#314b40" opacity=".28"/>
      <circle cx="0" cy="-63" r="42" fill="url(#lampHalo)" opacity=".66"/>
      <path d="M-5 0L-4 -57H4L5 0Z" fill="url(#woodGrad)" stroke="#5b402e" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-14 1H14" stroke="#5b402e" stroke-width="4" stroke-linecap="round"/>
      <path d="M-11 -57H11" stroke="#5b402e" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M-9 -73H9L12 -56H-12Z" fill="url(#glassGrad)" stroke="#5b402e" stroke-width="2.5"/>
      <path d="M0 -73V-56" stroke="#7d5638" stroke-width="1.4"/>
      <path d="M-13 -73L0 -87L13 -73Z" fill="#ca705b" stroke="#5b402e" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-7 -63Q-4 -68 0 -68" fill="none" stroke="#fff9dc" stroke-width="1.6" stroke-linecap="round" opacity=".86"/>
      <path d="M-8 0Q-14 -9 -21 -10Q-13 -3 -9 3ZM8 0Q15 -8 20 -7Q13 -2 9 3Z" fill="#6f9d6e"/>
      <path d="M-16 -34q10 4 16 0M8 -39q8 3 13 -1" fill="none" stroke="#6d4d34" stroke-width="1.1" opacity=".5"/>
    </g>
    <g id="roundTree">
      <ellipse cx="0" cy="2" rx="58" ry="11" fill="#325446" opacity=".26"/>
      <path d="M-11 0C-8 -28 -11 -50 -19 -74L12 -74C6 -50 7 -26 13 0Z" fill="url(#trunkGrad)" stroke="#584132" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-8 -29L-28 -55M6 -42L25 -62" stroke="#6f4f37" stroke-width="7" stroke-linecap="round"/>
      <path d="M0 -153C28 -162 55 -144 54 -117C78 -105 83 -76 62 -61C57 -37 29 -25 5 -33C-18 -22 -49 -32 -57 -56C-82 -70 -83 -102 -61 -117C-60 -143 -28 -159 0 -153Z" fill="url(#foliageMid)" stroke="#365344" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M-42 -128C-31 -148 -3 -151 14 -137C-3 -132 -18 -125 -28 -106C-43 -108 -51 -116 -42 -128Z" fill="#bcd38a" opacity=".48"/>
      <g fill="#3d6654" opacity=".5">
        <ellipse cx="-42" cy="-65" rx="18" ry="12"/><ellipse cx="28" cy="-48" rx="24" ry="13"/><ellipse cx="47" cy="-104" rx="14" ry="19"/>
      </g>
      <g fill="#a9ca81" opacity=".52">
        <ellipse cx="-6" cy="-132" rx="19" ry="12"/><ellipse cx="-53" cy="-103" rx="12" ry="10"/><ellipse cx="19" cy="-101" rx="22" ry="13"/>
      </g>
      <g fill="none" stroke="#345747" stroke-width="2.1" opacity=".54" stroke-linecap="round">
        <path d="M-42 -116q10 -12 23 -5M-14 -143q12 -4 20 5M27 -125q13 -7 23 3M-54 -80q11 9 22 2M-16 -64q13 -7 25 1M32 -77q11 3 16 -6M8 -97q9 -8 18 -2"/>
      </g>
      <g fill="#f3d17d" opacity=".85">
        <circle cx="-29" cy="-98" r="2.5"/><circle cx="38" cy="-113" r="2.2"/><circle cx="11" cy="-61" r="2.1"/>
      </g>
    </g>
    <g id="windmillBlade">
      <path d="M0 0V-100" stroke="#6b4c37" stroke-width="7" stroke-linecap="round"/>
      <path d="M0 -92L25 -83V-15L0 -8Z" fill="#f8e9c3" stroke="#6b4c37" stroke-width="3" stroke-linejoin="round"/>
      <path d="M0 -72L24 -64M0 -50L24 -42M0 -28L24 -20M13 -87V-12" fill="none" stroke="#9b7754" stroke-width="1.8" opacity=".8"/>
      <path d="M0 -89L-16 -82V-18L0 -13" fill="none" stroke="#6b4c37" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-16 -60H0M-16 -38H0" stroke="#806044" stroke-width="2"/>
    </g>
    <g id="palmTree">
      <ellipse cx="0" cy="4" rx="42" ry="10" fill="#315146" opacity=".25"/>
      <path d="M-7 0C-9 -37 -3 -72 15 -108L26 -104C10 -67 8 -34 12 0Z" fill="url(#trunkGrad)" stroke="#5c4230" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-4 -15Q2 -18 8 -15M-3 -33Q4 -36 11 -32M0 -52Q7 -55 14 -51M4 -72Q11 -74 18 -70M9 -91Q15 -92 21 -88" fill="none" stroke="#6e4c34" stroke-width="2" stroke-linecap="round" opacity=".72"/>
      <path d="M-4 -12Q3 -17 10 -12M-3 -31Q4 -35 12 -30M0 -50Q8 -53 15 -48M4 -70Q11 -73 19 -67" fill="none" stroke="#e1ba82" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
      <path d="M18 -104C-5 -117 -31 -115 -55 -103C-31 -106 -8 -98 10 -86Z" fill="url(#palmGrad)" stroke="#36584d" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M21 -107C2 -133 -21 -146 -47 -148C-25 -135 -6 -119 8 -99Z" fill="#79a66e" stroke="#36584d" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M23 -109C15 -137 9 -155 -1 -171C7 -149 10 -128 17 -105Z" fill="url(#palmGrad)" stroke="#36584d" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M24 -109C39 -135 57 -152 80 -161C58 -144 41 -124 29 -103Z" fill="#76a36c" stroke="#36584d" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M24 -105C49 -119 73 -122 96 -116C70 -112 48 -104 28 -91Z" fill="url(#palmGrad)" stroke="#36584d" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M20 -98C37 -101 54 -93 67 -80C51 -88 37 -90 18 -87Z" fill="#547f5b" stroke="#36584d" stroke-width="2.6" stroke-linejoin="round"/>
      <g fill="none" stroke="#d0dd93" stroke-width="1.8" stroke-linecap="round" opacity=".66">
        <path d="M16 -104C-4 -112 -27 -111 -43 -104M19 -112C5 -132 -14 -142 -33 -145M23 -113C39 -134 55 -147 70 -154M25 -103C45 -114 66 -117 84 -114"/>
      </g>
      <g fill="#7b5638" stroke="#543c2b" stroke-width="1.3">
        <circle cx="14" cy="-98" r="5"/><circle cx="24" cy="-94" r="4.5"/><circle cx="21" cy="-89" r="3.8"/>
      </g>
      <circle cx="15" cy="-100" r="1.6" fill="#d4a66a" opacity=".7"/>
    </g>
    <g id="starfish">
      <path d="M0 -11L3.2 -3.4L11.2 -3L5 2.2L7 10.2L0 5.8L-7 10.2L-5 2.2L-11.2 -3L-3.2 -3.4Z" fill="#e78768" stroke="#8f503e" stroke-width="1.8" stroke-linejoin="round"/>
      <g fill="#ffd3aa"><circle cx="0" cy="0" r="1.5"/><circle cx="0" cy="-5" r="1"/><circle cx="5" cy="-1" r="1"/><circle cx="-5" cy="-1" r="1"/><circle cx="3" cy="5" r="1"/><circle cx="-3" cy="5" r="1"/></g>
    </g>
  </defs>
  <rect width="1600" height="900" fill="url(#skyWash)"/>
  <rect width="1600" height="900" fill="url(#skyCool)"/>
  <rect width="1600" height="560" fill="url(#skyWarm)"/>

  <!-- sky light and sun -->
  <g fill="#ffe8aa" opacity=".13">
    <path d="M1090 258L636 0H866Z"/>
    <path d="M1090 258L1194 0H1386Z"/>
    <path d="M1090 258L1600 108V252Z"/>
    <path d="M1090 258L784 452H568Z"/>
    <path d="M1090 258L484 274L486 350Z"/>
  </g>
  <circle cx="1090" cy="258" r="368" fill="url(#sunHalo)"/>
  <circle cx="1090" cy="258" r="178" fill="url(#sunHaloInner)"/>
  <circle cx="1090" cy="258" r="84" fill="none" stroke="#fff5cd" stroke-width="2.4" opacity=".4"/>
  <circle cx="1090" cy="258" r="62" fill="url(#sunDisc)" stroke="#eebc6b" stroke-width="2"/>
  <path d="M1038 236q26 -30 68 -22" fill="none" stroke="#fffbe8" stroke-width="4.2" stroke-linecap="round" opacity=".72"/>

  <!-- high clouds -->
  <g opacity=".76">
    <path d="M-30 182C52 164 106 166 150 146C184 130 224 132 248 150C278 124 328 122 354 146C390 134 432 144 456 166C358 190 168 194 -30 182Z" fill="url(#cloudCream)" stroke="#c8a585" stroke-width="2"/>
    <path d="M68 168C132 158 174 142 214 142C238 128 268 130 282 146C310 132 338 140 354 158" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" opacity=".64"/>
    <path d="M114 159q18 -15 38 -3q14 -14 32 -3M248 153q14 -13 31 -3q12 -12 26 -2" fill="none" stroke="#c19b7e" stroke-width="2" stroke-linecap="round" opacity=".52"/>
    <path d="M356 100C406 84 448 92 478 70C504 52 542 56 560 76C592 68 624 82 634 102C566 120 446 122 356 100Z" fill="url(#cloudCream)" stroke="#c8a585" stroke-width="1.8" opacity=".78"/>
    <path d="M410 98C456 92 500 80 534 76C554 74 576 84 590 96" fill="none" stroke="#fffaf0" stroke-width="3.6" stroke-linecap="round" opacity=".56"/>
    <path d="M650 170C698 150 750 160 778 138C800 121 834 124 850 144C878 132 912 144 922 166C850 183 744 185 650 170Z" fill="url(#cloudCream)" stroke="#c39b7f" stroke-width="1.6" opacity=".58"/>
  </g>

  <!-- right cloud bank -->
  <g>
    <path d="M1144 222C1186 190 1234 188 1264 204C1288 162 1348 148 1386 178C1424 154 1482 166 1504 198C1542 190 1576 204 1620 226V294C1498 306 1312 294 1164 266Z" fill="url(#cloudGold)" stroke="#b68d73" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M1196 256C1310 278 1486 280 1600 262V288C1464 300 1302 290 1196 268Z" fill="#b89a87" opacity=".38"/>
    <path d="M1292 208C1308 186 1342 182 1358 200C1376 180 1410 180 1428 200C1448 192 1470 202 1480 218" fill="none" stroke="#fff4d7" stroke-width="5.2" stroke-linecap="round" opacity=".58"/>
    <path d="M1368 224q18 -17 38 -2q13 -14 32 -3M1496 238q14 -12 30 -2" fill="none" stroke="#b48a70" stroke-width="2.2" stroke-linecap="round" opacity=".52"/>
    <path d="M1152 260q18 -16 39 -3q13 -13 33 -2" fill="none" stroke="#f7ddb8" stroke-width="3.8" stroke-linecap="round" opacity=".48"/>
  </g>

  <!-- central billowing cloud bank -->
  <g>
    <path d="M420 354C454 322 500 326 528 302C558 256 630 238 678 274C714 244 772 248 798 288C840 260 906 270 924 312C970 294 1028 308 1048 340C1090 326 1138 344 1158 374C1002 402 666 404 420 380Z" fill="url(#cloudCream)" stroke="#bf9579" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M448 368C614 396 920 394 1142 368C1054 408 608 410 448 368Z" fill="#a88e7c" opacity=".38"/>
    <path d="M506 316C534 280 598 266 636 292C664 266 722 264 750 288C790 264 842 276 860 306" fill="none" stroke="#fff9e9" stroke-width="6" stroke-linecap="round" opacity=".64"/>
    <path d="M600 312q20 -20 44 -5q16 -16 38 -2M812 326q18 -18 40 -3q15 -14 34 -2M1010 344q15 -14 34 -2q12 -11 28 0M464 344q13 -13 30 -3" fill="none" stroke="#c29b7f" stroke-width="2.2" stroke-linecap="round" opacity=".58"/>
  </g>

  <!-- far birds -->
  <g fill="none" stroke="#596c68" stroke-width="2.3" stroke-linecap="round" opacity=".78">
    <path d="M844 202q8 -8 16 0q8 -8 16 0"/>
    <path d="M896 180q7 -6 13 0q7 -6 13 0"/>
    <path d="M930 210q6 -5 11 0q6 -5 11 0"/>
    <path d="M1318 168q7 -6 13 0q7 -6 13 0"/>
    <path d="M1366 190q6 -5 11 0q6 -5 11 0"/>
    <path d="M714 188q6 -5 11 0q6 -5 11 0"/>
  </g>

  <!-- distant mountains -->
  <g>
    <path d="M0 456V394C72 378 128 386 180 350C226 318 254 294 298 314C338 332 362 360 408 356C456 352 492 318 540 294C574 277 608 298 640 328C672 358 712 354 766 334C816 316 858 334 914 354C974 374 1038 352 1092 374C1146 396 1194 372 1244 340C1290 310 1326 300 1372 326C1424 355 1458 386 1516 370C1552 360 1580 376 1600 390V476H0Z" fill="url(#farMountain)" stroke="#5f8989" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M540 296L598 338L574 374L528 348L510 378L478 354Z" fill="#cad8bd" opacity=".48"/>
    <path d="M540 296L494 338L470 396L504 380L530 400Z" fill="#467a82" opacity=".34"/>
    <path d="M298 316L342 356L322 386L294 364L272 388Z" fill="#d0dabf" opacity=".42"/>
    <path d="M298 316L264 356L252 398L282 380Z" fill="#477b83" opacity=".3"/>
    <path d="M1244 342L1198 374L1210 412L1262 372L1286 398L1318 368Z" fill="#d2d9ba" opacity=".38"/>
    <path d="M1244 342L1282 374L1320 414L1286 396L1260 418Z" fill="#477a82" opacity=".36"/>
    <path d="M764 336L804 362L786 392L760 370Z" fill="#d6dcc0" opacity=".34"/>
    <g fill="none" stroke="#4c7b83" stroke-width="2" stroke-linecap="round" opacity=".38">
      <path d="M540 304L522 342L544 365M298 324L282 352L296 371M1244 350L1266 380L1252 406M180 360L202 382L194 407M914 362L934 388L922 414M1372 338L1392 364"/>
    </g>
    <g fill="#4e7d7f" opacity=".5">
      <path d="M330 396l5 -14l5 14Z"/><path d="M342 400l4 -11l4 11Z"/><path d="M390 408l5 -15l5 15Z"/>
      <path d="M620 408l5 -16l5 16Z"/><path d="M634 412l4 -12l4 12Z"/><path d="M694 404l6 -18l6 18Z"/>
      <path d="M702 408l4 -12l4 12Z"/><path d="M1074 410l5 -15l5 15Z"/><path d="M1144 420l5 -14l5 14Z"/>
      <path d="M1336 414l5 -15l5 15Z"/><path d="M1350 420l4 -12l4 12Z"/><path d="M1428 414l6 -17l6 17Z"/>
    </g>
    <g fill="none" stroke="#e2e5c9" stroke-width="2.4" stroke-linecap="round" opacity=".34">
      <path d="M548 310l24 24M554 306l22 24M1254 356l18 16M1366 346l16 16"/>
    </g>
  </g>

  <!-- sea -->
  <rect x="0" y="438" width="1600" height="462" fill="url(#seaWash)"/>
  <path d="M0 438H1600V470C1360 460 1188 470 1002 460C790 448 558 466 0 452Z" fill="#c7e9dc" opacity=".4"/>
  <path d="M1124 440H1600V602C1480 618 1328 602 1192 570Z" fill="url(#sunPath)" opacity=".58"/>
  <path d="M0 440H1600" fill="none" stroke="#fff5d8" stroke-width="2" opacity=".54"/>

  <!-- sun path and distant shimmer -->
  <g fill="none" stroke="#fff4c3" stroke-linecap="round">
    <path d="M1020 500h30M1060 512h45M1012 528h34M1088 540h28M1048 558h50M998 578h30M1092 594h34M1054 616h42M1016 640h28" stroke-width="3" opacity=".62"/>
    <path d="M950 476h24M982 484h30M1010 472h18M1114 478h28M1142 488h18" stroke-width="2" opacity=".52"/>
  </g>
  <g fill="none" stroke="#d6f1e6" stroke-linecap="round">
    <path d="M716 462h34M766 468h22M810 460h28M866 472h26M918 466h18M712 492q16 -5 32 0M760 504q22 -6 44 0M832 490q18 -5 36 0M902 510q20 -6 40 0M960 498q15 -4 30 0M692 534q20 -6 40 0M754 552q24 -7 48 0M838 538q18 -5 36 0M902 570q24 -6 48 0M716 588q22 -7 44 0M792 616q26 -7 52 0M876 610q18 -5 36 0" stroke-width="2.8" opacity=".58"/>
    <path d="M1390 474q20 -5 40 0M1456 486q24 -6 48 0M1522 472q22 -5 44 0M1416 514q22 -6 44 0M1482 532q26 -7 52 0M1542 512q20 -5 40 0M1434 562q24 -6 48 0M1512 582q22 -6 44 0M1398 604q26 -7 52 0M1470 630q24 -7 48 0M1552 622q20 -5 40 0" stroke-width="3" opacity=".55"/>
  </g>
  <g fill="none" stroke="#377785" stroke-width="2.2" stroke-linecap="round" opacity=".34">
    <path d="M734 480q20 6 40 0M782 520q22 6 44 0M850 548q20 5 40 0M728 566q24 6 48 0M808 594q24 6 48 0M874 634q24 6 48 0M1430 500q22 6 44 0M1500 548q24 6 48 0M1424 588q22 6 44 0M1500 614q24 6 48 0"/>
  </g>

  <!-- distant sailboat -->
  <g transform="translate(828 494)">
    <ellipse cx="0" cy="15" rx="27" ry="4" fill="#2f6f7b" opacity=".34"/>
    <path d="M-18 2Q0 10 18 2L13 10H-13Z" fill="#75513a" stroke="#4d382b" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-2 2V-36" stroke="#584131" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M0 -34L-18 -1H0Z" fill="#fff4d1" stroke="#9b8060" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M3 -29Q17 -18 15 0H3Z" fill="#f1d49b" stroke="#9b8060" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M1 -36L10 -32L1 -29Z" fill="#db735c" stroke="#8b4e3e" stroke-width="1"/>
    <path d="M-20 15q10 -3 20 0q10 3 20 0" fill="none" stroke="#d6f1e4" stroke-width="1.8" opacity=".76"/>
  </g>

  <!-- low cloud sea at horizon -->
  <g opacity=".9">
    <path d="M-20 438C60 412 130 422 184 404C250 382 312 398 348 420C400 404 460 414 492 438C544 430 596 442 628 460C500 488 280 492 -20 470Z" fill="url(#cloudCream)" stroke="#caa783" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M54 444q28 -20 58 -6q22 -18 50 -3M260 440q22 -16 46 -3M390 448q20 -14 42 -2" fill="none" stroke="#fff9ea" stroke-width="4.5" stroke-linecap="round" opacity=".62"/>
    <path d="M106 450q26 -16 56 -4M330 434q18 -12 38 -2" fill="none" stroke="#bd9c82" stroke-width="2" stroke-linecap="round" opacity=".48"/>
    <path d="M1024 430C1082 412 1134 420 1174 406C1230 386 1296 398 1340 420C1392 410 1436 420 1468 438C1392 464 1168 470 1024 452Z" fill="url(#cloudGold)" stroke="#b99479" stroke-width="2" stroke-linejoin="round" opacity=".86"/>
    <path d="M1128 436q22 -14 46 -3q17 -12 36 -2M1296 434q18 -12 38 -2" fill="none" stroke="#fff4db" stroke-width="3.6" stroke-linecap="round" opacity=".54"/>
  </g>

  <!-- valley mist -->
  <path d="M0 478C220 448 390 456 560 472C714 486 856 482 1000 462C1150 442 1310 450 1600 474V508C1340 488 1190 484 1010 494C810 506 650 508 490 498C310 486 150 492 0 510Z" fill="url(#mistCream)" opacity=".54"/>
  <!-- left rolling hills -->
  <g>
    <path d="M0 648V502C76 476 152 488 224 466C286 448 340 462 392 488C450 516 508 512 570 532C632 552 690 542 748 562C802 580 846 602 900 628L958 724H0Z" fill="url(#hillMid)" stroke="#41695b" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M0 528C76 504 150 516 216 494C276 476 326 486 380 510C316 516 240 526 174 548C106 566 54 568 0 580Z" fill="#c6d28c" opacity=".42"/>
    <path d="M0 590C98 564 206 568 316 584C408 598 508 596 606 616C464 634 246 634 0 648Z" fill="#8bad73" opacity=".5"/>
    <g fill="none" stroke="#315748" stroke-linecap="round" opacity=".36">
      <path d="M32 558q96 -18 190 4M82 592q118 -18 236 2M206 534q72 -10 142 10M454 586q80 -8 154 14M602 612q58 -5 112 8M22 624q116 -12 232 2" stroke-width="2.4"/>
      <path d="M280 610q72 -10 146 4M110 642q76 -10 154 -2M520 616q62 -6 120 10" stroke-width="2" opacity=".7"/>
    </g>
    <g fill="#a6c082" opacity=".5">
      <ellipse cx="92" cy="610" rx="54" ry="12"/><ellipse cx="386" cy="596" rx="62" ry="11"/><ellipse cx="666" cy="620" rx="56" ry="11"/>
    </g>
    <use href="#roundTree" transform="translate(135 566) scale(.76)"/>
    <use href="#roundTree" transform="translate(285 552) scale(.58)"/>
    <use href="#roundTree" transform="translate(438 578) scale(.68)"/>
    <use href="#roundTree" transform="translate(600 586) scale(.58)"/>
    <use href="#roundTree" transform="translate(734 616) scale(.5)"/>
  </g>

  <!-- right headland and hill -->
  <g>
    <path d="M1058 666C1082 606 1118 556 1160 516C1204 474 1252 452 1300 456C1344 460 1380 484 1422 496C1476 512 1534 494 1600 478V720L1058 720Z" fill="url(#hillBack)" stroke="#456d60" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M1100 584C1142 530 1192 488 1252 470C1300 456 1344 470 1384 492C1318 492 1254 512 1200 554C1162 584 1130 616 1108 650Z" fill="#c8d78f" opacity=".38"/>
    <g fill="none" stroke="#3e6656" stroke-width="2.4" stroke-linecap="round" opacity=".34">
      <path d="M1110 608q62 -34 124 -37M1178 624q68 -27 136 -19M1306 522q60 10 110 37M1292 574q68 -2 130 22M1170 554q46 -22 94 -17"/>
    </g>
    <g fill="#9fbe7d" opacity=".44">
      <ellipse cx="1164" cy="592" rx="48" ry="13"/><ellipse cx="1324" cy="610" rx="64" ry="14"/><ellipse cx="1502" cy="542" rx="54" ry="12"/>
    </g>
    <use href="#roundTree" transform="translate(1138 592) scale(.56)"/>
    <use href="#roundTree" transform="translate(1372 588) scale(.62)"/>
    <use href="#roundTree" transform="translate(1418 584) scale(.5)"/>
    <use href="#roundTree" transform="translate(1548 568) scale(.58)"/>
  </g>

  <!-- lighthouse -->
  <g>
    <path d="M1394 604C1420 570 1456 556 1492 562C1528 556 1570 568 1604 608V644H1382Z" fill="url(#stoneDark)" stroke="#4f4438" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M1412 600C1438 576 1464 572 1492 580C1520 572 1550 580 1578 604C1544 598 1512 604 1484 614C1462 602 1436 598 1412 600Z" fill="#c7b68f" opacity=".52"/>
    <g transform="translate(1492 0)">
      <circle cx="0" cy="310" r="112" fill="url(#lampHalo)" opacity=".72"/>
      <path d="M-12 306L-324 224L-342 318Z" fill="#fff0a6" opacity=".12"/>
      <path d="M12 306L108 246V360Z" fill="#fff0a6" opacity=".14"/>
      <ellipse cx="0" cy="579" rx="46" ry="10" fill="#344c44" opacity=".3"/>
      <path d="M-30 578L-16 338H16L30 578Z" fill="url(#lighthouseCream)" stroke="#5d4537" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-29.4 570L-27.2 530H27.2L29.4 570Z" fill="url(#lighthouseRed)" stroke="#75473c" stroke-width="2.4"/>
      <path d="M-22.8 472L-20.3 430H20.3L22.8 472Z" fill="url(#lighthouseRed)" stroke="#75473c" stroke-width="2.4"/>
      <path d="M-17.8 410L-17 392H17L17.8 410Z" fill="url(#lighthouseRed)" stroke="#75473c" stroke-width="2"/>
      <path d="M18 576L9 340H16L30 578Z" fill="#544940" opacity=".2"/>
      <path d="M-25 566L-14 346H-8L-20 566Z" fill="#fff9e5" opacity=".34"/>
      <path d="M-36 566H36L42 586H-42Z" fill="url(#stoneGrad)" stroke="#5a4638" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M-31 566V558H31V566M-22 566v-8M-11 566v-8M0 566v-8M11 566v-8M22 566v-8" fill="none" stroke="#6f5944" stroke-width="2.6" stroke-linecap="round"/>
      <use href="#windowSquare" transform="translate(0 500) scale(.54)"/>
      <use href="#windowRound" transform="translate(0 384) scale(.48)"/>
      <path d="M-30 338H30L28 323H-28Z" fill="#75533b" stroke="#4e3b2f" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-33 324H33M-30 324V337M-18 324V337M-6 324V337M6 324V337M18 324V337M30 324V337" fill="none" stroke="#5d4433" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-17 303H17L14 338H-14Z" fill="#5c473a" stroke="#44342c" stroke-width="3" stroke-linejoin="round"/>
      <rect x="-12" y="308" width="9" height="23" rx="1.5" fill="url(#glassGrad)" stroke="#47362d" stroke-width="2"/>
      <rect x="3" y="308" width="9" height="23" rx="1.5" fill="url(#glassGrad)" stroke="#47362d" stroke-width="2"/>
      <circle cx="0" cy="319" r="15" fill="url(#sunDisc)" opacity=".55"/>
      <path d="M-22 303Q-15 281 0 269Q15 281 22 303Z" fill="url(#tileTerracotta)" stroke="#5c4236" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M-17 296Q-9 282 0 276" fill="none" stroke="#f1c3a0" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>
      <path d="M0 269V247" stroke="#5b4334" stroke-width="3" stroke-linecap="round"/>
      <path d="M1 249L21 255L1 261Z" fill="#e1b555" stroke="#6d5036" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="0" cy="269" r="4.5" fill="url(#brassGrad)" stroke="#5e4533" stroke-width="2"/>
      <path d="M-21 579Q0 588 21 579L18 595Q0 602 -18 595Z" fill="#b4a17e" stroke="#5b493a" stroke-width="2.6"/>
    </g>
    <path d="M1404 612C1436 592 1464 594 1492 604C1522 592 1556 600 1584 620C1552 616 1522 620 1490 632C1464 620 1436 616 1404 612Z" fill="#b9a887" stroke="#54473b" stroke-width="3"/>
    <g fill="none" stroke="#fff8e5" stroke-linecap="round">
      <path d="M1370 620q24 -17 52 -4q18 -18 46 -7q15 -12 34 -3" stroke-width="4" opacity=".8"/>
      <path d="M1418 632q20 -13 42 -3q16 -13 36 -3" stroke-width="3" opacity=".68"/>
      <path d="M1538 628q20 -10 42 -2" stroke-width="3.4" opacity=".75"/>
    </g>
  </g>

  <!-- windmill -->
  <g>
    <path d="M1136 626C1150 594 1180 578 1228 576C1276 578 1306 596 1324 626Z" fill="#7fa373" stroke="#446958" stroke-width="3"/>
    <ellipse cx="1228" cy="616" rx="58" ry="12" fill="#36564a" opacity=".24"/>
    <path d="M1192 612L1204 454H1252L1264 612Z" fill="url(#wallCream)" stroke="#5e4839" stroke-width="4" stroke-linejoin="round"/>
    <path d="M1192 612L1204 454H1252L1264 612Z" fill="url(#stuccoMarks)"/>
    <path d="M1226 612L1224 456H1252L1264 612Z" fill="#6b5a4d" opacity=".15"/>
    <path d="M1188 592H1268L1274 618H1182Z" fill="url(#stoneGrad)" stroke="#5e4938" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M1198 592l3 -16M1214 588l2 -12M1244 588l-1 5M1258 592l-2 13" stroke="#7c654e" stroke-width="1.8" opacity=".55"/>
    <use href="#windowWarm" transform="translate(1228 526) scale(.68)"/>
    <path d="M1213 612V580Q1228 566 1243 580V612Z" fill="url(#woodGrad)" stroke="#59402f" stroke-width="3"/>
    <path d="M1228 574V612" stroke="#6e4c34" stroke-width="2"/>
    <circle cx="1237" cy="594" r="2.4" fill="url(#brassGrad)" stroke="#5c432f" stroke-width="1"/>
    <path d="M1195 456C1204 422 1218 405 1228 397C1238 405 1252 422 1261 456Z" fill="url(#tileTerracotta)" stroke="#5d4436" stroke-width="4" stroke-linejoin="round"/>
    <path d="M1203 447C1210 424 1220 411 1228 404" fill="none" stroke="#f2c5a1" stroke-width="2.5" stroke-linecap="round" opacity=".62"/>
    <path d="M1193 456H1263L1258 464H1198Z" fill="#a75849" stroke="#5d4436" stroke-width="2.4"/>
    <g transform="translate(1228 438) rotate(-14)">
      <use href="#windmillBlade"/>
      <use href="#windmillBlade" transform="rotate(90)"/>
      <use href="#windmillBlade" transform="rotate(180)"/>
      <use href="#windmillBlade" transform="rotate(270)"/>
      <circle r="13" fill="url(#brassGrad)" stroke="#5e4432" stroke-width="3"/>
      <circle r="4.5" fill="#6d4d36"/>
      <circle cx="-3" cy="-3" r="2.6" fill="#fff2b1" opacity=".75"/>
    </g>
    <path d="M1168 590q14 -22 36 -30M1280 580q20 10 30 30" fill="none" stroke="#557a5c" stroke-width="3.4" stroke-linecap="round"/>
  </g>

  <!-- distant wisps of chimney smoke -->
  <g fill="none" stroke="url(#smokeGrad)" stroke-linecap="round">
    <path d="M1092 490C1080 468 1104 452 1090 430C1080 414 1098 400 1090 382" stroke-width="18" opacity=".55"/>
    <path d="M1150 492C1162 470 1142 454 1154 432C1162 416 1148 406 1154 392" stroke-width="14" opacity=".42"/>
  </g>

  <!-- hilltop village ground -->
  <path d="M826 708C884 652 988 624 1114 620C1236 616 1348 638 1444 682L1470 722C1370 676 1268 660 1132 660C1018 660 924 686 870 720Z" fill="#86a874" stroke="#416756" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M880 692C950 652 1030 640 1120 640C1214 640 1304 650 1372 676C1282 660 1196 654 1110 656C1018 658 946 674 896 704Z" fill="#c3d18b" opacity=".42"/>

  <!-- hillside trees behind the village -->
  <use href="#roundTree" transform="translate(794 654) scale(.64)"/>
  <use href="#roundTree" transform="translate(1266 644) scale(.52)"/>
  <use href="#roundTree" transform="translate(1344 648) scale(.58)"/>
  <path d="M742 666q28 -46 60 -53M1260 650q-14 -33 -40 -48M1340 650q24 -40 58 -44" fill="none" stroke="#537b5d" stroke-width="4" stroke-linecap="round"/>

  <!-- hillside atelier cottage -->
  <g>
    <ellipse cx="876" cy="688" rx="104" ry="17" fill="#345246" opacity=".28"/>
    <path d="M812 682V610L882 552L930 592V682Z" fill="url(#wallCream)" stroke="#5d4637" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M930 594L958 610V678L930 684Z" fill="url(#wallShade)" stroke="#5d4637" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M812 610L882 552L958 610L958 616L882 564L812 618Z" fill="url(#tileSeafoam)" stroke="#3f5e65" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M806 608L882 544L958 608L944 616L882 563L820 616Z" fill="url(#tileSeafoam)" stroke="#3d5e67" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M820 601L882 551L945 601" fill="none" stroke="#bfe1da" stroke-width="2.6" stroke-linecap="round" opacity=".64"/>
    <path d="M884 544L882 526H897L899 547Z" fill="#c4a783" stroke="#5a4738" stroke-width="2.6"/>
    <path d="M812 682V610L882 552L930 592" fill="url(#stuccoMarks)" opacity=".76"/>
    <path d="M814 670H952V683H814Z" fill="url(#stoneGrad)" stroke="#5b493a" stroke-width="2.6"/>
    <path d="M826 670v-8M842 670v-8M858 670v-8M874 670v-8M890 670v-8M906 670v-8M922 670v-8M938 670v-8" stroke="#77634d" stroke-width="1.8" opacity=".7"/>
    <path d="M850 682V642Q865 624 880 642V682Z" fill="url(#woodGrad)" stroke="#57402f" stroke-width="2.8"/>
    <path d="M865 632V682" stroke="#6c4b35" stroke-width="1.8"/>
    <circle cx="875" cy="660" r="2.3" fill="url(#brassGrad)" stroke="#5d432e" stroke-width=".9"/>
    <use href="#windowWarm" transform="translate(915 632) scale(.48)"/>
    <use href="#flowerBox" transform="translate(915 649) scale(.52)"/>
    <path d="M813 620Q800 654 806 684M821 616Q808 646 814 666" fill="none" stroke="#4f7b58" stroke-width="3" stroke-linecap="round"/>
    <g fill="#6c9b66" stroke="#426750" stroke-width=".9">
      <ellipse cx="806" cy="641" rx="6" ry="3.2" transform="rotate(-28 806 641)"/><ellipse cx="800" cy="659" rx="5.5" ry="3" transform="rotate(24 800 659)"/><ellipse cx="817" cy="626" rx="5" ry="2.8" transform="rotate(-16 817 626)"/>
    </g>
    <path d="M805 682Q789 672 786 688M953 677Q968 670 976 684" fill="none" stroke="#537d5b" stroke-width="3.5" stroke-linecap="round"/>
  </g>

  <!-- village inn and map shop -->
  <g>
    <ellipse cx="1078" cy="690" rx="118" ry="19" fill="#314b41" opacity=".3"/>
    <path d="M984 684V610L1082 518L1178 606V684Z" fill="url(#wallCream)" stroke="#5d4535" stroke-width="4" stroke-linejoin="round"/>
    <path d="M1128 684L1126 602L1178 606V684Z" fill="url(#wallShade)" stroke="#5d4535" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M984 610V684H1178V606L1128 620" fill="url(#stuccoMarks)" opacity=".76"/>
    <path d="M968 613L1018 560L1082 506L1142 560L1194 610L1178 624L1136 578L1082 526L1026 578L984 625Z" fill="url(#tileTerracotta)" stroke="#6c4037" stroke-width="4" stroke-linejoin="round"/>
    <path d="M986 607L1030 564L1082 515L1134 564L1178 607" fill="none" stroke="#f4c4a0" stroke-width="3" stroke-linecap="round" opacity=".62"/>
    <path d="M1082 506V488H1096L1097 512Z" fill="#b8784f" stroke="#5e4032" stroke-width="3" stroke-linejoin="round"/>
    <path d="M1138 566V496H1153V580Z" fill="url(#stoneGrad)" stroke="#5c4435" stroke-width="3" stroke-linejoin="round"/>
    <path d="M1135 495H1157L1155 506H1137Z" fill="#9a6a4a" stroke="#5c4435" stroke-width="2.4"/>
    <path d="M996 684V612L1082 528L1118 560" fill="none" stroke="#7b5a3e" stroke-width="5" stroke-linecap="round" opacity=".72"/>
    <path d="M1082 528V684M1001 614H1170M1001 648H1170M1042 566V684M1122 566V684" fill="none" stroke="#8b6746" stroke-width="4.4" opacity=".82"/>
    <path d="M984 672H1178V686H984Z" fill="url(#stoneGrad)" stroke="#5d4938" stroke-width="2.8"/>
    <path d="M998 672v-9M1016 672v-9M1034 672v-9M1052 672v-9M1070 672v-9M1088 672v-9M1106 672v-9M1124 672v-9M1142 672v-9M1160 672v-9" stroke="#776048" stroke-width="1.8" opacity=".66"/>
    <path d="M1064 684V639Q1082 620 1100 639V684Z" fill="url(#woodGrad)" stroke="#543b2c" stroke-width="3.2"/>
    <path d="M1082 628V684M1070 650H1094" fill="none" stroke="#6c4a31" stroke-width="2.2"/>
    <circle cx="1093" cy="663" r="2.6" fill="url(#brassGrad)" stroke="#5d402b" stroke-width="1"/>
    <path d="M1054 686H1110L1104 696H1060Z" fill="url(#stoneGrad)" stroke="#5b4738" stroke-width="2.5"/>
    <use href="#windowWarm" transform="translate(1025 638) scale(.68)"/>
    <use href="#windowSquare" transform="translate(1132 640) scale(.58)"/>
    <use href="#flowerBox" transform="translate(1025 661) scale(.65)"/>
    <use href="#flowerBox" transform="translate(1132 657) scale(.56)"/>
    <!-- little dormer -->
    <path d="M1040 582L1082 546L1124 582V602H1040Z" fill="url(#wallCream)" stroke="#654936" stroke-width="3"/>
    <path d="M1032 584L1082 540L1132 584L1123 592L1082 556L1041 592Z" fill="url(#tileSeafoam)" stroke="#3e5f66" stroke-width="2.8" stroke-linejoin="round"/>
    <use href="#windowRound" transform="translate(1082 580) scale(.48)"/>
    <!-- hanging compass sign -->
    <path d="M1180 610L1212 610" stroke="#5c412f" stroke-width="4" stroke-linecap="round"/>
    <path d="M1196 611V624" stroke="#6c4b34" stroke-width="2.6"/>
    <circle cx="1196" cy="638" r="13" fill="url(#brassGrad)" stroke="#624730" stroke-width="2.6"/>
    <path d="M1196 628L1200 638L1196 648L1192 638Z" fill="#b95e4c" stroke="#6a4133" stroke-width="1.3"/>
    <circle cx="1196" cy="638" r="2.2" fill="#fff2bb"/>
    <path d="M1032 684q-8 -14 -20 -15M1125 685q10 -12 22 -12" fill="none" stroke="#5e8c62" stroke-width="3.4" stroke-linecap="round"/>
  </g>

  <!-- fisherman's cottage -->
  <g>
    <ellipse cx="1390" cy="707" rx="105" ry="18" fill="#304b42" opacity=".28"/>
    <path d="M1312 702V630L1390 566L1468 628V702Z" fill="url(#wallPeach)" stroke="#604637" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M1440 700V638L1468 628V702Z" fill="url(#wallShade)" stroke="#604637" stroke-width="3"/>
    <path d="M1296 632L1342 584L1390 550L1438 584L1485 630L1474 641L1432 598L1390 568L1348 598L1308 642Z" fill="url(#tileMoss)" stroke="#455b42" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M1310 628L1390 558L1470 628" fill="none" stroke="#d9da9a" stroke-width="2.6" stroke-linecap="round" opacity=".58"/>
    <path d="M1312 702V630L1390 566L1438 602" fill="url(#stuccoMarks)" opacity=".74"/>
    <path d="M1316 690H1468V703H1316Z" fill="url(#stoneGrad)" stroke="#5b4738" stroke-width="2.5"/>
    <path d="M1332 690v-8M1350 690v-8M1368 690v-8M1386 690v-8M1404 690v-8M1422 690v-8M1440 690v-8M1458 690v-8" stroke="#776048" stroke-width="1.8" opacity=".68"/>
    <path d="M1356 702V660Q1374 641 1392 660V702Z" fill="url(#woodGrad)" stroke="#56402f" stroke-width="2.8"/>
    <circle cx="1386" cy="679" r="2.3" fill="url(#brassGrad)" stroke="#5c422e" stroke-width=".9"/>
    <use href="#windowRound" transform="translate(1426 648) scale(.55)"/>
    <!-- striped awning -->
    <path d="M1344 646L1412 646L1422 663L1336 663Z" fill="#f4dca5" stroke="#664b38" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M1356 647L1350 663M1372 647L1370 663M1388 647L1389 663M1404 647L1408 663" stroke="#cb6c58" stroke-width="7"/>
    <path d="M1338 663q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0" fill="none" stroke="#8e5c48" stroke-width="2.2" stroke-linecap="round"/>
    <use href="#flowerBox" transform="translate(1362 668) scale(.5)"/>
    <path d="M1404 704q9 -16 22 -15M1312 698q-8 -13 -20 -12" fill="none" stroke="#5e8c62" stroke-width="3.2" stroke-linecap="round"/>
  </g>

  <!-- lanterns and bunting between houses -->
  <path d="M952 602Q984 626 1002 610M1176 606Q1250 634 1312 612" fill="none" stroke="#624937" stroke-width="2.2" stroke-linecap="round"/>
  <g stroke="#6a4b36" stroke-width="1.4" stroke-linejoin="round">
    <path d="M966 609l6 1l-3 10Z" fill="#e7735d"/><path d="M982 616l6 1l-3 10Z" fill="#efc15f"/>
    <path d="M1196 615l7 2l-4 10Z" fill="#e7735d"/><path d="M1216 621l7 2l-4 10Z" fill="#7cb6ac"/>
    <path d="M1236 624l7 2l-4 10Z" fill="#efc15f"/><path d="M1256 625l7 1l-4 10Z" fill="#e7735d"/>
    <path d="M1276 623l7 1l-4 10Z" fill="#7cb6ac"/><path d="M1296 619l7 0l-4 10Z" fill="#efc15f"/>
  </g>
  <use href="#pathLantern" transform="translate(1228 692) scale(.74)"/>
  <use href="#pathLantern" transform="translate(972 705) scale(.58)"/>

  <!-- foreground meadow and beach cove -->
  <g>
    <path d="M-20 900V748C112 718 252 724 390 742C540 762 694 728 838 710C974 694 1112 708 1210 742C1284 768 1342 804 1390 844L1454 900Z" fill="url(#hillFront)" stroke="#365b50" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M-20 786C110 756 248 756 390 774C522 790 672 764 810 744C676 794 498 824 308 820C182 818 66 838 -20 864Z" fill="#9cbb75" opacity=".34"/>
    <path d="M-10 900V840C90 806 210 808 332 820C448 832 564 814 670 804C520 858 330 882 142 900Z" fill="#315d50" opacity=".46"/>
    <path d="M1170 900C1220 852 1290 814 1378 792C1462 772 1542 770 1620 782V900Z" fill="url(#sandGrad)" stroke="#9a7951" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M1332 900C1380 856 1454 822 1558 808L1620 804V900Z" fill="url(#sandShade)" opacity=".6"/>
    <path d="M1318 832C1374 798 1448 778 1530 772C1566 770 1596 772 1620 776V798C1560 790 1492 796 1432 810C1388 820 1348 836 1318 854Z" fill="url(#sandWet)" opacity=".86"/>
    <g fill="none" stroke="#fff9e7" stroke-linecap="round">
      <path d="M1296 854C1344 816 1412 792 1490 784C1536 780 1578 782 1616 788" stroke-width="6" opacity=".82"/>
      <path d="M1330 848C1384 818 1452 800 1520 796C1556 794 1590 796 1620 802" stroke-width="3.2" opacity=".7"/>
      <path d="M1370 852q22 -15 48 -7q18 -14 40 -6M1470 832q22 -13 46 -5q18 -10 36 -3M1552 818q20 -9 40 -2" stroke-width="3.4" opacity=".76"/>
    </g>
    <g fill="none" stroke="#4d959b" stroke-width="2.4" stroke-linecap="round" opacity=".5">
      <path d="M1370 778q22 -8 44 0M1448 760q20 -7 40 0M1516 756q24 -8 48 0M1570 770q18 -6 36 0M1402 748q18 -6 36 0"/>
    </g>
    <g fill="none" stroke="#fff2bb" stroke-width="2.6" stroke-linecap="round" opacity=".68">
      <path d="M1398 766h22M1470 748h28M1532 746h18M1582 760h18"/>
    </g>
  </g>

  <!-- winding stream from the village to the cove -->
  <g>
    <path d="M1182 690C1196 718 1204 742 1240 760C1294 788 1352 800 1416 820L1446 838C1374 834 1304 814 1240 788C1192 768 1172 738 1158 700Z" fill="#355d58" opacity=".34"/>
    <path d="M1186 688C1202 718 1212 740 1248 756C1300 780 1362 794 1428 812L1444 832C1372 828 1300 808 1236 782C1190 762 1178 734 1162 696Z" fill="url(#streamGrad)" stroke="#3e7277" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M1190 704C1204 728 1218 744 1248 756C1292 774 1338 786 1382 796" fill="none" stroke="#d7f4e8" stroke-width="3.6" stroke-linecap="round" opacity=".7"/>
    <g fill="none" stroke="#2f7b88" stroke-width="2.2" stroke-linecap="round" opacity=".45">
      <path d="M1216 730q14 4 26 1M1254 764q18 7 38 4M1314 790q22 7 44 5M1366 806q20 5 40 4"/>
    </g>
    <g fill="#b7aa88" stroke="#655746" stroke-width="2">
      <ellipse cx="1168" cy="738" rx="13" ry="8" transform="rotate(-14 1168 738)"/>
      <ellipse cx="1188" cy="772" rx="16" ry="9" transform="rotate(10 1188 772)"/>
      <ellipse cx="1214" cy="788" rx="11" ry="7"/>
      <ellipse cx="1266" cy="803" rx="15" ry="8" transform="rotate(-8 1266 803)"/>
      <ellipse cx="1328" cy="822" rx="12" ry="7"/>
    </g>
    <g fill="none" stroke="#4f805d" stroke-width="2.8" stroke-linecap="round">
      <path d="M1162 748q-8 -24 -17 -34M1170 758q4 -26 12 -36M1220 800q-7 -24 -2 -37M1482 842q5 -23 16 -31M1496 846q13 -20 24 -24"/>
    </g>
    <g fill="#a97451" stroke="#61432f" stroke-width="1.2">
      <ellipse cx="1148" cy="716" rx="4.5" ry="9" transform="rotate(24 1148 716)"/><ellipse cx="1158" cy="720" rx="4" ry="8" transform="rotate(28 1158 720)"/>
      <ellipse cx="1502" cy="814" rx="4.5" ry="9" transform="rotate(-16 1502 814)"/><ellipse cx="1513" cy="816" rx="4" ry="8" transform="rotate(-14 1513 816)"/>
    </g>
  </g>

  <!-- winding village path -->
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M802 912C886 854 1014 832 1142 780C1190 760 1238 760 1262 732C1258 708 1200 700 1088 688" stroke="#426557" stroke-width="84" opacity=".34"/>
    <path d="M802 908C886 850 1014 828 1142 776C1190 756 1238 756 1262 728C1258 704 1200 696 1088 684" stroke="#8e6d4b" stroke-width="78" opacity=".58"/>
    <path d="M802 902C886 844 1014 822 1142 770C1190 750 1238 750 1262 722C1258 698 1200 690 1088 678" stroke="url(#pathGrad)" stroke-width="68"/>
    <path d="M786 892C870 834 1002 812 1134 762" stroke="#f8e5b6" stroke-width="5" opacity=".62"/>
    <path d="M1216 732C1196 708 1152 700 1094 690" stroke="#f8e5b6" stroke-width="4" opacity=".52"/>
  </g>
  <g fill="#8d7557" opacity=".62">
    <ellipse cx="852" cy="868" rx="7" ry="3"/><ellipse cx="928" cy="833" rx="5" ry="2.4"/><ellipse cx="1018" cy="812" rx="6.5" ry="2.8"/>
    <ellipse cx="1118" cy="778" rx="5" ry="2.3"/><ellipse cx="1188" cy="744" rx="5.2" ry="2.4"/><ellipse cx="1250" cy="714" rx="4.8" ry="2.2"/><ellipse cx="1150" cy="694" rx="4.5" ry="2"/>
  </g>
  <g fill="#f5e3b8" opacity=".58">
    <ellipse cx="884" cy="856" rx="4" ry="1.8"/><ellipse cx="1048" cy="804" rx="4.5" ry="1.9"/><ellipse cx="1154" cy="760" rx="4" ry="1.7"/><ellipse cx="1236" cy="726" rx="3.8" ry="1.6"/>
  </g>

  <!-- arched stone bridge -->
  <g transform="translate(1224 758) rotate(-20)">
    <ellipse cx="0" cy="28" rx="78" ry="12" fill="#2f544d" opacity=".3"/>
    <path d="M-72 4Q0 -34 72 4L70 20Q0 2 -70 20Z" fill="url(#stoneDark)" stroke="#53463a" stroke-width="3"/>
    <path d="M-58 19Q0 -18 58 19L54 35Q0 6 -54 35Z" fill="#6b5e4d" stroke="#4f4338" stroke-width="2.6"/>
    <path d="M-58 6Q0 -32 58 6" fill="none" stroke="#e2d1aa" stroke-width="7" stroke-linecap="round"/>
    <path d="M-56 4Q0 -32 56 4" fill="none" stroke="#8a7659" stroke-width="2.4" stroke-linecap="round"/>
    <g stroke="#665745" stroke-width="2" stroke-linecap="round">
      <path d="M-44 0v-25M-28 -11v-24M-10 -17v-23M10 -17v-23M28 -11v-24M44 0v-25"/>
    </g>
    <path d="M-56 23Q0 -11 56 23" fill="none" stroke="#4f6e66" stroke-width="3.2" opacity=".8"/>
    <g fill="#a99b7d">
      <ellipse cx="-28" cy="-29" rx="13" ry="8"/><ellipse cx="4" cy="-36" rx="15" ry="8"/><ellipse cx="34" cy="-27" rx="13" ry="8"/>
    </g>
    <g fill="none" stroke="#497157" stroke-width="2.5" stroke-linecap="round">
      <path d="M-42 18q-11 -12 -19 -9M45 18q11 -10 18 -6"/>
    </g>
  </g>

  <!-- palms and coastal planting -->
  <use href="#palmTree" transform="translate(642 786) scale(1.18)"/>
  <use href="#palmTree" transform="translate(1552 760) scale(.96)"/>
  <use href="#palmTree" transform="translate(1510 746) scale(.56)"/>
  <use href="#roundTree" transform="translate(752 728) scale(.38)"/>
  <g>
    <path d="M1260 836C1278 808 1312 802 1340 818C1362 800 1400 810 1408 838C1372 848 1312 850 1260 836Z" fill="url(#foliageDark)" stroke="#315649" stroke-width="2.8"/>
    <path d="M1278 826C1292 812 1312 812 1326 822M1348 822C1360 812 1378 814 1388 828" fill="none" stroke="#9fbe7d" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <g fill="#e6b85b"><circle cx="1292" cy="820" r="2.2"/><circle cx="1368" cy="818" r="2.4"/><circle cx="1316" cy="832" r="1.8"/></g>
  </g>
  <g>
    <path d="M548 744C566 716 602 708 630 724C654 704 696 718 702 748C662 760 594 760 548 744Z" fill="url(#foliageMid)" stroke="#365a4c" stroke-width="2.8"/>
    <path d="M568 734C584 720 606 720 622 730M644 728C658 716 676 720 686 734" fill="none" stroke="#c0d58a" stroke-width="2.8" stroke-linecap="round" opacity=".68"/>
  </g>

  <!-- hand-painted trail sign and compass -->
  <g transform="translate(806 756)">
    <ellipse cx="0" cy="-3" rx="26" ry="7" fill="#2f5146" opacity=".28"/>
    <path d="M-5 -2L-3 -82H4L6 -2Z" fill="url(#woodGrad)" stroke="#59402f" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M-34 -72L14 -72L30 -61L14 -50L-34 -50Z" fill="#f0d799" stroke="#6b4e36" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-16 -72L32 -66L50 -56L32 -44L-14 -46Z" fill="#d8e4c0" stroke="#56614a" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-23 -61h27M24 -56h-24" fill="none" stroke="#6c5b42" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="3" cy="-31" r="12" fill="url(#brassGrad)" stroke="#684b31" stroke-width="2.6"/>
    <path d="M3 -40L6 -31L3 -22L0 -31Z" fill="#b75e4c" stroke="#704332" stroke-width="1.1"/>
    <circle cx="3" cy="-31" r="2" fill="#fff0b2"/>
    <path d="M-15 -20q9 -6 18 -1M8 -18q8 -5 15 0" fill="none" stroke="#6c9a69" stroke-width="2.6" stroke-linecap="round"/>
    <use href="#grassTuft" transform="translate(-18 -1) scale(.42)"/>
    <use href="#grassTuft" transform="translate(18 -2) scale(.36) scale(-1 1)"/>
  </g>

  <!-- split-rail fence along the meadow -->
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M536 740L742 756M542 759L738 774" stroke="#9f7248" stroke-width="7"/>
    <path d="M536 738L742 754M542 757L738 772" stroke="#e0b77c" stroke-width="2.2" opacity=".7"/>
    <path d="M558 724V778M620 730V782M686 736V788M736 740V790" stroke="#735039" stroke-width="8"/>
    <path d="M555 724V778M617 730V782M683 736V788M733 740V790" stroke="#d1a36d" stroke-width="2.4" opacity=".75"/>
  </g>

  <!-- weathered wooden pier -->
  <g>
    <path d="M1338 896L1612 848L1618 878L1350 908Z" fill="#294a44" opacity=".3"/>
    <path d="M1358 870L1612 826L1616 846L1364 890Z" fill="url(#woodGrad)" stroke="#59402f" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M1372 868L1370 886M1406 862L1404 880M1440 856L1438 874M1474 850L1472 868M1508 844L1506 862M1542 838L1540 856M1576 832L1574 850" stroke="#6d4b33" stroke-width="2.4" opacity=".72"/>
    <path d="M1362 866L1608 824" stroke="#efca8d" stroke-width="2.6" stroke-linecap="round" opacity=".62"/>
    <g fill="url(#woodGrad)" stroke="#573e2e" stroke-width="2.8">
      <path d="M1380 884L1387 883L1392 916L1385 917Z"/><path d="M1472 867L1479 866L1484 899L1477 900Z"/><path d="M1572 850L1579 849L1584 884L1577 885Z"/>
    </g>
    <path d="M1388 904Q1480 892 1558 878" fill="none" stroke="#e3c58c" stroke-width="2.4" stroke-dasharray="7 6" opacity=".76"/>
    <path d="M1354 866V842M1530 834V812" stroke="#735039" stroke-width="5" stroke-linecap="round"/>
    <circle cx="1354" cy="838" r="6" fill="url(#brassGrad)" stroke="#5d422f" stroke-width="2"/>
    <circle cx="1530" cy="808" r="6" fill="url(#brassGrad)" stroke="#5d422f" stroke-width="2"/>
  </g>

  <!-- little moored boat in the cove -->
  <g transform="translate(1394 764) rotate(-4)">
    <ellipse cx="0" cy="16" rx="52" ry="8" fill="#2f6970" opacity=".3"/>
    <path d="M-48 0Q-3 13 48 0L35 19Q-2 26 -34 17Z" fill="url(#woodGrad)" stroke="#563d2e" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-41 5Q-2 15 41 5" fill="none" stroke="#f0c98d" stroke-width="2.3" opacity=".68"/>
    <path d="M-24 1L-19 18M0 3V21M22 1L18 18" stroke="#6d4a33" stroke-width="2"/>
    <path d="M-30 -1L30 -1L24 -14L-22 -14Z" fill="#f7e2b2" stroke="#644a36" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M-20 -13L-15 -1M-6 -13L-4 -1M8 -13L8 -1M20 -13L16 -1" stroke="#cf6f5d" stroke-width="6"/>
    <path d="M-19 6L-45 -12M-42 -14L-49 -10" stroke="#8c6744" stroke-width="4" stroke-linecap="round"/>
    <path d="M19 5L45 -11M43 -13L50 -9" stroke="#8c6744" stroke-width="4" stroke-linecap="round"/>
    <circle cx="33" cy="-10" r="7" fill="url(#lampHalo)" opacity=".8"/>
    <path d="M31 -17H36L38 -9H29Z" fill="url(#glassGrad)" stroke="#5e422f" stroke-width="1.8"/>
    <path d="M-54 19q12 -4 24 -1q12 -3 24 0q12 -3 24 0q12 -3 24 0" fill="none" stroke="#fff5d9" stroke-width="2.6" stroke-linecap="round" opacity=".74"/>
  </g>

  <!-- tiny original traveler setting out toward the village -->
  <g transform="translate(902 824) scale(.98)">
    <ellipse cx="1" cy="3" rx="27" ry="8" fill="#355449" opacity=".32"/>
    <g fill="#77583f" opacity=".32">
      <ellipse cx="-5" cy="13" rx="5" ry="2.2"/><ellipse cx="10" cy="19" rx="5" ry="2.2"/><ellipse cx="28" cy="24" rx="4.8" ry="2"/><ellipse cx="47" cy="27" rx="4.4" ry="1.9"/>
    </g>
    <!-- walking staff and boots -->
    <path d="M-25 -48L-30 1" stroke="#704f36" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M-25 -47L-35 -51" stroke="#704f36" stroke-width="3" stroke-linecap="round"/>
    <path d="M-12 -4L-17 1H-3L-2 -5Z" fill="#5f4130" stroke="#3f2f27" stroke-width="2"/>
    <path d="M8 -5L7 1H21L22 -7Z" fill="#5f4130" stroke="#3f2f27" stroke-width="2"/>
    <path d="M-12 -21L-9 -5H-1L1 -21M7 -22L7 -6H16L18 -23Z" fill="#6b705d" stroke="#3f4a42" stroke-width="2"/>
    <!-- cloak and tunic -->
    <path d="M-19 -69C-35 -49 -38 -28 -29 -13C-18 -19 -8 -24 2 -24C12 -21 20 -16 27 -10C29 -35 22 -56 12 -69Z" fill="#b9644e" stroke="#6f3f35" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M-10 -67C-9 -49 -10 -34 -13 -22M7 -66C10 -49 12 -35 11 -21" fill="none" stroke="#e6a074" stroke-width="2.2" stroke-linecap="round" opacity=".62"/>
    <path d="M-13 -69C-5 -77 9 -77 18 -68L20 -29C10 -22 -4 -22 -16 -29Z" fill="#d8b36f" stroke="#654a37" stroke-width="2.5"/>
    <path d="M-11 -31H15" stroke="#6e513b" stroke-width="3.2"/>
    <circle cx="2" cy="-31" r="3" fill="url(#brassGrad)" stroke="#5e432f" stroke-width="1.2"/>
    <!-- backpack and bedroll -->
    <path d="M-19 -68C-25 -60 -25 -40 -17 -35C-7 -31 5 -32 11 -40C15 -52 12 -65 5 -71C-3 -75 -13 -74 -19 -68Z" fill="#5f806d" stroke="#354f48" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M-13 -68C-12 -58 -12 -46 -15 -37M1 -70C3 -58 3 -47 0 -36" fill="none" stroke="#d6c18d" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-19 -71Q-5 -81 10 -73L12 -66Q-2 -72 -19 -64Z" fill="#d9a85e" stroke="#684b35" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M-14 -70L-11 -66M-5 -73L-2 -69M4 -73L6 -68" stroke="#7b583c" stroke-width="1.6"/>
    <path d="M-9 -45H4V-36H-9Z" fill="#d7b47c" stroke="#715238" stroke-width="1.8"/>
    <!-- arms, scarf and lantern -->
    <path d="M-18 -64Q-27 -55 -26 -47" fill="none" stroke="#c35e4c" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M16 -64Q25 -55 25 -44L24 -33" fill="none" stroke="#c35e4c" stroke-width="7" stroke-linecap="round"/>
    <circle cx="24" cy="-33" r="3.4" fill="#f1c9a1" stroke="#6e4b37" stroke-width="1.3"/>
    <path d="M24 -29V-23" stroke="#614632" stroke-width="1.8"/>
    <circle cx="24" cy="-14" r="18" fill="url(#lampHalo)" opacity=".68"/>
    <path d="M17 -21H31L34 -9H14Z" fill="url(#glassGrad)" stroke="#5b422f" stroke-width="2"/>
    <path d="M16 -21H32M19 -9H29" stroke="#654833" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="24" cy="-15" r="3.2" fill="#fff6bd"/>
    <path d="M-20 -70Q-3 -61 18 -70Q22 -66 20 -61Q0 -53 -22 -62Q-25 -66 -20 -70Z" fill="#f0d197" stroke="#654a36" stroke-width="2.2"/>
    <path d="M16 -66Q27 -60 31 -51Q24 -55 16 -59Z" fill="#e99370" stroke="#754737" stroke-width="1.7"/>
    <!-- head and broad straw hat -->
    <ellipse cx="3" cy="-78" rx="12" ry="13" fill="#f2c69b" stroke="#684936" stroke-width="2.2"/>
    <path d="M-8 -79Q-6 -68 2 -65Q11 -67 14 -78Q8 -73 -1 -74Z" fill="#70492f"/>
    <path d="M-24 -84C-22 -94 24 -96 30 -84C20 -77 -14 -76 -24 -84Z" fill="#e7bd6e" stroke="#6e5035" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-14 -84C-11 -95 -3 -101 5 -101C14 -101 20 -94 23 -84C9 -80 -3 -80 -14 -84Z" fill="#f2d288" stroke="#6e5035" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-13 -86C-1 -81 11 -82 23 -86" fill="none" stroke="#bf684e" stroke-width="5"/>
    <path d="M15 -91L30 -104L26 -88Z" fill="#77aab2" stroke="#476a73" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M17 -90L27 -99" stroke="#d7ede3" stroke-width="1.2" opacity=".8"/>
    <g fill="none" stroke="#9c7444" stroke-width="1.2" opacity=".62">
      <path d="M-10 -87Q2 -83 13 -86M-6 -91Q3 -94 12 -92"/>
    </g>
  </g>

  <!-- stranded treasure chest and beachcomber details -->
  <g transform="translate(1508 866) rotate(-5)">
    <ellipse cx="0" cy="18" rx="38" ry="8" fill="#6e5138" opacity=".32"/>
    <circle cx="0" cy="-3" r="45" fill="url(#lampHalo)" opacity=".28"/>
    <path d="M-27 3H27V20H-27Z" fill="url(#woodGrad)" stroke="#553d2d" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M-27 -2Q-26 -21 0 -22Q26 -21 27 -2Z" fill="#a97447" stroke="#553d2d" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M-18 -2V19M18 -2V19" stroke="url(#brassGrad)" stroke-width="4"/>
    <path d="M-27 2H27" stroke="#684a34" stroke-width="2.6"/>
    <rect x="-5" y="-2" width="10" height="11" rx="2" fill="url(#brassGrad)" stroke="#5f442f" stroke-width="1.8"/>
    <circle cx="0" cy="3" r="2" fill="#6a4a32"/>
    <path d="M27 5q8 -12 16 -8M-28 7q-9 -7 -15 -1" fill="none" stroke="#679260" stroke-width="2.7" stroke-linecap="round"/>
  </g>
  <use href="#shell" transform="translate(1306 872) rotate(-18) scale(.68)"/>
  <use href="#shell" transform="translate(1454 888) rotate(22) scale(.55)"/>
  <use href="#starfish" transform="translate(1418 868) rotate(18) scale(.72)"/>
  <use href="#starfish" transform="translate(1590 822) rotate(-14) scale(.52)"/>
  <g fill="#fff2c8" opacity=".7">
    <circle cx="1490" cy="852" r="2.2"/><circle cx="1542" cy="846" r="1.7"/><circle cx="1574" cy="860" r="1.9"/><circle cx="1376" cy="882" r="1.6"/>
  </g>

  <!-- foreground rocks and grasses -->
  <g>
    <path d="M132 884C137 858 160 844 191 846C220 848 239 866 242 890Z" fill="url(#stoneGrad)" stroke="#5e5142" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M150 878C158 862 174 854 193 856C178 862 170 870 166 884Z" fill="#f4e5bd" opacity=".52"/>
    <path d="M214 892C218 876 232 868 248 870C264 872 274 880 277 894Z" fill="url(#stoneDark)" stroke="#594d40" stroke-width="2.6"/>
    <path d="M294 892C297 870 316 857 339 861C362 865 374 878 376 894Z" fill="url(#stoneGrad)" stroke="#5e5142" stroke-width="2.8"/>
    <path d="M642 886C648 866 666 856 686 858C708 860 722 872 725 890Z" fill="url(#stoneDark)" stroke="#594d40" stroke-width="2.8"/>
    <path d="M1294 872C1298 852 1314 842 1332 846C1349 850 1358 860 1360 876Z" fill="url(#stoneGrad)" stroke="#655644" stroke-width="2.8"/>
  </g>
  <g>
    <use href="#grassTuft" transform="translate(42 884) scale(.92)"/>
    <use href="#grassTuft" transform="translate(108 856) scale(.68)"/>
    <use href="#grassTuft" transform="translate(270 888) scale(1.02) scale(-1 1)"/>
    <use href="#grassTuft" transform="translate(398 858) scale(.76)"/>
    <use href="#grassTuft" transform="translate(506 832) scale(.6)"/>
    <use href="#grassTuft" transform="translate(584 892) scale(1.12)"/>
    <use href="#grassTuft" transform="translate(748 850) scale(.72) scale(-1 1)"/>
    <use href="#grassTuft" transform="translate(786 902) scale(1.04)"/>
    <use href="#grassTuft" transform="translate(1004 896) scale(.86) scale(-1 1)"/>
    <use href="#grassTuft" transform="translate(1092 878) scale(.68)"/>
    <use href="#grassTuft" transform="translate(1164 900) scale(.98)"/>
    <use href="#grassTuft" transform="translate(1302 848) scale(.66)"/>
    <use href="#grassTuft" transform="translate(1338 886) scale(.9) scale(-1 1)"/>
    <use href="#grassTuft" transform="translate(1250 782) scale(.46)"/>
  </g>

  <!-- framed wildflower clusters -->
  <g>
    <use href="#daisy" transform="translate(72 852) scale(.9)"/>
    <use href="#daisy" transform="translate(98 838) scale(.68) rotate(12)"/>
    <use href="#poppy" transform="translate(152 844) scale(.9) rotate(-5)"/>
    <use href="#poppy" transform="translate(184 868) scale(.7) rotate(8)"/>
    <use href="#bluebell" transform="translate(224 866) scale(.78)"/>
    <use href="#daisy" transform="translate(332 876) scale(.82) rotate(-8)"/>
    <use href="#bluebell" transform="translate(440 846) scale(.72) rotate(4)"/>
    <use href="#poppy" transform="translate(478 858) scale(.92) rotate(6)"/>
    <use href="#daisy" transform="translate(522 844) scale(.74)"/>
    <use href="#poppy" transform="translate(558 874) scale(.66) rotate(-12)"/>
    <use href="#daisy" transform="translate(708 882) scale(.84)"/>
    <use href="#bluebell" transform="translate(736 866) scale(.68) rotate(-5)"/>
    <use href="#poppy" transform="translate(1014 878) scale(.72) rotate(4)"/>
    <use href="#daisy" transform="translate(1042 892) scale(.7)"/>
    <use href="#bluebell" transform="translate(1124 870) scale(.64) rotate(8)"/>
    <use href="#daisy" transform="translate(1188 880) scale(.72) rotate(-6)"/>
    <use href="#poppy" transform="translate(1288 820) scale(.64) rotate(-10)"/>
  </g>

  <!-- hanging wind chime -->
  <g transform="translate(944 603)">
    <path d="M0 0V16" stroke="#6d4d36" stroke-width="2"/>
    <path d="M-9 16H9" stroke="#79563a" stroke-width="3" stroke-linecap="round"/>
    <path d="M-7 17V32M0 17V40M7 17V27" stroke="#a17a50" stroke-width="1.4"/>
    <path d="M-10 31H-4L-5 42H-9Z" fill="#92c3bd" stroke="#4e7576" stroke-width="1.2"/>
    <path d="M-3 38H3L2 49H-2Z" fill="#f1ca70" stroke="#916d36" stroke-width="1.2"/>
    <path d="M4 26H10L9 36H5Z" fill="#df8a70" stroke="#8b4e3e" stroke-width="1.2"/>
    <circle cx="0" cy="51" r="2.5" fill="url(#brassGrad)" stroke="#745431" stroke-width="1"/>
  </g>

  <!-- butterflies and drifting light -->
  <g transform="translate(470 664) rotate(-12)">
    <path d="M0 0C-18 -19 -27 -5 -13 6C-8 10 -3 8 0 2Z" fill="#f3c668" stroke="#8a6138" stroke-width="1.8"/>
    <path d="M1 0C19 -17 28 -3 14 7C8 10 3 7 1 2Z" fill="#f7d98b" stroke="#8a6138" stroke-width="1.8"/>
    <path d="M0 2C-11 10 -17 19 -7 19C-3 19 0 13 0 6Z" fill="#e8a65d" stroke="#8a6138" stroke-width="1.5"/>
    <path d="M1 2C12 10 18 18 8 18C4 18 1 13 1 6Z" fill="#efbc6d" stroke="#8a6138" stroke-width="1.5"/>
    <path d="M0 -1V10" stroke="#5d432e" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g transform="translate(1412 730) rotate(16) scale(.8)">
    <path d="M0 0C-17 -17 -25 -3 -12 7C-7 10 -2 8 0 2Z" fill="#f0a878" stroke="#8a543d" stroke-width="1.8"/>
    <path d="M1 0C18 -16 26 -2 13 8C8 10 3 7 1 2Z" fill="#f6c898" stroke="#8a543d" stroke-width="1.8"/>
    <path d="M0 2C-10 10 -15 18 -6 18C-2 18 0 12 0 6Z" fill="#de8b61" stroke="#8a543d" stroke-width="1.5"/>
    <path d="M1 2C11 10 17 17 7 17C3 17 1 12 1 6Z" fill="#eca372" stroke="#8a543d" stroke-width="1.5"/>
    <path d="M0 -1V9" stroke="#5d432e" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g>
    <use href="#sparkle" transform="translate(372 724) scale(.72)"/>
    <use href="#sparkle" transform="translate(604 680) scale(.52)"/>
    <use href="#sparkle" transform="translate(796 712) scale(.62)"/>
    <use href="#sparkle" transform="translate(1006 704) scale(.48)"/>
    <use href="#sparkle" transform="translate(1304 722) scale(.56)"/>
    <use href="#sparkle" transform="translate(1468 696) scale(.46)"/>
    <use href="#sparkle" transform="translate(690 826) scale(.42)"/>
    <use href="#sparkle" transform="translate(1098 822) scale(.38)"/>
  </g>
  <g fill="#fff0a2">
    <circle cx="410" cy="750" r="2"/><circle cx="446" cy="724" r="1.4"/><circle cx="640" cy="718" r="1.8"/><circle cx="778" cy="780" r="1.5"/>
    <circle cx="962" cy="776" r="1.6"/><circle cx="1262" cy="744" r="1.8"/><circle cx="1366" cy="690" r="1.4"/><circle cx="1570" cy="706" r="1.6"/>
  </g>

  <!-- gulls closer to shore -->
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M1174 412Q1186 396 1201 409Q1213 392 1231 404" stroke="#5e706b" stroke-width="3.4"/>
    <path d="M1185 405Q1196 401 1207 406Q1218 399 1230 404" stroke="#fff7e5" stroke-width="2.2"/>
    <path d="M1288 452Q1298 438 1311 449Q1322 434 1337 445" stroke="#5e706b" stroke-width="3"/>
    <path d="M1297 446Q1306 442 1316 446Q1325 440 1336 444" stroke="#fff7e5" stroke-width="1.8"/>
  </g>

  <!-- atmospheric finishing layers -->
  <path d="M-20 696C108 668 230 676 338 694C446 712 536 710 628 694C520 726 348 742 188 730C96 724 34 734 -20 748Z" fill="url(#mistCream)" opacity=".26"/>
  <path d="M1028 706C1130 690 1222 698 1310 710C1412 724 1512 706 1620 692V722C1524 736 1424 746 1322 734C1220 722 1128 722 1028 730Z" fill="url(#mistCream)" opacity=".2"/>
  <rect x="0" y="650" width="1600" height="250" fill="url(#bottomShade)" opacity=".72"/>
  <rect width="1600" height="900" fill="url(#vignette)"/>
  <rect width="1600" height="900" fill="url(#paperGrain)" opacity=".58"/>
</svg>
`;

export { titleIllustrationSvg };
export const titleIllustrationDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(titleIllustrationSvg)}`;
