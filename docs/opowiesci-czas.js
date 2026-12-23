/* Strażnik czasu (01A): SVG Polandballa, 24 miny/kierunki. Źródło czasu: odtwarzacz symulacji albo jawna data opisu.
   Żadnego losowania emocji ani osobnego zegara. Metadane historii wybierają minę; spojrzenie może śledzić punkt. */
(function () {
  "use strict";
  const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 170 138\" width=\"170\" height=\"138\" role=\"img\" aria-hidden=\"true\"><defs><clipPath id=\"clipopTime\"><circle cx=\"82\" cy=\"52\" r=\"44\"/></clipPath><radialGradient id=\"whiteopTime\" cx=\".3\" cy=\".2\" r=\".92\"><stop offset=\"0\" stop-color=\"#fffefb\"/><stop offset=\".68\" stop-color=\"#FFFDF6\"/><stop offset=\"1\" stop-color=\"#d9d3c8\"/></radialGradient><radialGradient id=\"redopTime\" cx=\".26\" cy=\".18\" r=\"1\"><stop offset=\"0\" stop-color=\"#FF5750\"/><stop offset=\".40\" stop-color=\"#E23B3B\"/><stop offset=\"1\" stop-color=\"#A91E28\"/></radialGradient><linearGradient id=\"frontopTime\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#487C89\"/><stop offset=\"1\" stop-color=\"#2B5468\"/></linearGradient><linearGradient id=\"screenopTime\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#E1E3D8\"/><stop offset=\".24\" stop-color=\"#FFFDF6\"/><stop offset=\"1\" stop-color=\"#F6F2E6\"/></linearGradient></defs><ellipse cx=\"85\" cy=\"133\" rx=\"66\" ry=\"3.3\" fill=\"#2B1D0E\" opacity=\".13\"/><g class=\"head\"><g clip-path=\"url(#clipopTime)\"><circle cx=\"82\" cy=\"52\" r=\"44\" fill=\"url(#whiteopTime)\"/><path d=\"M29 56 Q83 61 135 45 L137 109 L29 110Z\" fill=\"url(#redopTime)\"/><path d=\"M49 21 Q66 8 88 12\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".8\"/></g><circle cx=\"82\" cy=\"52\" r=\"44\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.4\"/><g class=\"eyes\"></g></g><g class=\"clock\"><path d=\"M15 81 Q15 70 26 70 H141 Q151 70 156 78 L163 87 V117 Q163 125 153 126 H32 L18 115Z\" fill=\"#233E4A\" stroke=\"#2B1D0E\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M24 70 H142 Q150 70 156 78 L163 87 H33 L15 81 Q15 73 24 70Z\" fill=\"#6C98A1\" stroke=\"#2B1D0E\" stroke-width=\"2\" stroke-linejoin=\"round\"/><rect x=\"7\" y=\"80\" width=\"146\" height=\"43\" rx=\"9\" fill=\"url(#frontopTime)\" stroke=\"#2B1D0E\" stroke-width=\"3.1\"/><path d=\"M15 88 H143\" stroke=\"#A3C1C1\" stroke-width=\"1.25\" opacity=\".65\" stroke-linecap=\"round\"/><rect x=\"15\" y=\"88\" width=\"130\" height=\"29\" rx=\"5.5\" fill=\"#172F39\" stroke=\"#1D3033\" stroke-width=\"1.5\"/><rect x=\"18\" y=\"90\" width=\"124\" height=\"25\" rx=\"4\" fill=\"url(#screenopTime)\"/><text class=\"year\" x=\"80\" y=\"111.5\" text-anchor=\"middle\" font-family=\"Inter,DejaVu Sans,sans-serif\" font-weight=\"800\" font-size=\"23.5\" fill=\"#254B5D\" style=\"font-variant-numeric:tabular-nums\">1840</text><circle cx=\"23\" cy=\"102\" r=\"1.5\" fill=\"#8DB1A1\"/><circle cx=\"137\" cy=\"102\" r=\"1.5\" fill=\"#8DB1A1\"/></g></svg>";
  const OCZY = {
  "neutral": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.0\" ry=\"12.0\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"67.8\" cy=\"48.5\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"66.2\" cy=\"45.7\" r=\"1.8\" fill=\"#fff\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.0\" ry=\"12.0\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"96.3\" cy=\"44.6\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"94.7\" cy=\"41.800000000000004\" r=\"1.8\" fill=\"#fff\"/>",
  "curious": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.0\" ry=\"12.0\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"69.5\" cy=\"47.7\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"67.9\" cy=\"44.900000000000006\" r=\"1.8\" fill=\"#fff\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.0\" ry=\"12.0\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"98.0\" cy=\"43.800000000000004\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"96.4\" cy=\"41.00000000000001\" r=\"1.8\" fill=\"#fff\"/>",
  "happy": "<path d=\"M58.5 49.6 Q66.5 35.6 74.5 49.6\" stroke=\"#2B1D0E\" stroke-width=\"3.5\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M87 45.7 Q95 31.700000000000003 103 45.7\" stroke=\"#2B1D0E\" stroke-width=\"3.5\" stroke-linecap=\"round\" fill=\"none\"/>",
  "wow": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"10.4\" ry=\"14.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"67.2\" cy=\"48.0\" rx=\"4.2\" ry=\"5.5\" fill=\"#1D140A\"/><circle cx=\"65.60000000000001\" cy=\"45.2\" r=\"1.8\" fill=\"#fff\"/><path d=\"M59.5 29.6 Q66.5 25.6 73.5 29.6\" stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linecap=\"round\" fill=\"none\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"10.4\" ry=\"14.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"95.7\" cy=\"44.1\" rx=\"4.2\" ry=\"5.5\" fill=\"#1D140A\"/><circle cx=\"94.10000000000001\" cy=\"41.300000000000004\" r=\"1.8\" fill=\"#fff\"/><path d=\"M88 25.700000000000003 Q95 21.700000000000003 102 25.700000000000003\" stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linecap=\"round\" fill=\"none\"/>",
  "thinking": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.0\" ry=\"12.5\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"64.6\" cy=\"44.0\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"62.99999999999999\" cy=\"41.2\" r=\"1.8\" fill=\"#fff\"/><path d=\"M59.5 32.6 Q66.5 28.6 73.5 31.6\" stroke=\"#2B1D0E\" stroke-width=\"2.0\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.0\" ry=\"10.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"93.1\" cy=\"40.1\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"91.5\" cy=\"37.300000000000004\" r=\"1.8\" fill=\"#fff\"/><path d=\"M88 24.700000000000003 Q95 20.700000000000003 102 23.700000000000003\" stroke=\"#2B1D0E\" stroke-width=\"2.0\" fill=\"none\" stroke-linecap=\"round\"/>",
  "sad": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.0\" ry=\"10.7\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"65.7\" cy=\"49.5\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"64.10000000000001\" cy=\"46.7\" r=\"1.8\" fill=\"#fff\"/><path d=\"M59.5 35.6 L73.5 32.6\" stroke=\"#2B1D0E\" stroke-width=\"2.3\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.0\" ry=\"10.7\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"94.2\" cy=\"45.6\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"92.60000000000001\" cy=\"42.800000000000004\" r=\"1.8\" fill=\"#fff\"/><path d=\"M88 28.700000000000003 L102 31.700000000000003\" stroke=\"#2B1D0E\" stroke-width=\"2.3\" stroke-linecap=\"round\"/>",
  "blink": "<path d=\"M58.5 46.6 Q66.5 49.6 74.5 46.6\" stroke=\"#2B1D0E\" stroke-width=\"3.2\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M87 42.7 Q95 45.7 103 42.7\" stroke=\"#2B1D0E\" stroke-width=\"3.2\" stroke-linecap=\"round\" fill=\"none\"/>",
  "focus": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.0\" ry=\"9.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"69.0\" cy=\"48.300000000000004\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"67.4\" cy=\"45.50000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M58.5 33.6 L74.5 35.6\" stroke=\"#2B1D0E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.0\" ry=\"9.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"97.5\" cy=\"44.400000000000006\" rx=\"5.1\" ry=\"7.0\" fill=\"#1D140A\"/><circle cx=\"95.9\" cy=\"41.60000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M87 31.700000000000003 L103 29.700000000000003\" stroke=\"#2B1D0E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>",
  "delight": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"10\" ry=\"14\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"66.9\" cy=\"47.7\" rx=\"6.2\" ry=\"8.4\" fill=\"#1D140A\"/><polygon points=\"66.90,42.00 68.20,45.01 71.47,45.32 69.00,47.48 69.72,50.68 66.90,49.01 64.08,50.68 64.80,47.48 62.33,45.32 65.60,45.01\" fill=\"#F8CE66\"/><circle cx=\"70.0\" cy=\"51.6\" r=\"1.15\" fill=\"#fff\"/><path d=\"M58.5 29.6 Q66.5 27.6 74.5 29.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"10\" ry=\"14\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"95.4\" cy=\"43.800000000000004\" rx=\"6.2\" ry=\"8.4\" fill=\"#1D140A\"/><polygon points=\"95.40,38.10 96.70,41.11 99.97,41.42 97.50,43.58 98.22,46.78 95.40,45.11 92.58,46.78 93.30,43.58 90.83,41.42 94.10,41.11\" fill=\"#F8CE66\"/><circle cx=\"98.5\" cy=\"47.7\" r=\"1.15\" fill=\"#fff\"/><path d=\"M87 25.700000000000003 Q95 23.700000000000003 103 25.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "laugh": "<path d=\"M58.5 49.6 Q66.5 34.6 74.5 49.6\" stroke=\"#2B1D0E\" stroke-width=\"3.3\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M60.5 53.6 Q66.5 49.6 72.5 53.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"1.35\" stroke-linecap=\"round\"/><path d=\"M87 45.7 Q95 30.700000000000003 103 45.7\" stroke=\"#2B1D0E\" stroke-width=\"3.3\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M89 49.7 Q95 45.7 101 49.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"1.35\" stroke-linecap=\"round\"/><path d=\"M104 47.45 Q100.75 52.0 101.725 53.95 Q104 56.550000000000004 106.275 53.95 Q107.25 52.0 104 47.45Z\" fill=\"#83C5DE\" stroke=\"#487C89\" stroke-width=\".8\"/><circle cx=\"103.22\" cy=\"51.675000000000004\" r=\"0.6174999999999999\" fill=\"#fff\"/>",
  "wink": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.5\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"68.2\" cy=\"47.9\" rx=\"5\" ry=\"7\" fill=\"#1D140A\"/><circle cx=\"66.60000000000001\" cy=\"45.1\" r=\"1.8\" fill=\"#fff\"/><path d=\"M87 45.7 Q95 35.7 103 45.7\" stroke=\"#2B1D0E\" stroke-width=\"3.3\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M87 30.700000000000003 Q95 28.200000000000003 103 29.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "skeptical": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"10\" ry=\"13\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"65.5\" cy=\"48.6\" rx=\"4.8\" ry=\"7\" fill=\"#1D140A\"/><circle cx=\"63.9\" cy=\"45.800000000000004\" r=\"1.8\" fill=\"#fff\"/><path d=\"M58.5 28.6 Q66.5 26.1 74.5 29.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><path d=\"M86 41.7 L104 41.7 Q104 54.7 95 54.7 Q86 54.7 86 41.7Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"96\" cy=\"46.900000000000006\" rx=\"4.8\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"94.7\" cy=\"45.2\" r=\"1.25\" fill=\"#fff\"/><path d=\"M87 29.700000000000003 Q95 31.200000000000003 103 32.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "fear": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"11.0\" ry=\"15.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"66.8\" cy=\"46.800000000000004\" rx=\"3.3\" ry=\"4.6\" fill=\"#1D140A\"/><circle cx=\"65.2\" cy=\"44.00000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M58.5 30.6 Q66.5 28.1 74.5 27.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"11.0\" ry=\"15.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"95.3\" cy=\"42.900000000000006\" rx=\"3.3\" ry=\"4.6\" fill=\"#1D140A\"/><circle cx=\"93.7\" cy=\"40.10000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M87 23.700000000000003 Q95 24.200000000000003 103 26.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "angry": "<path d=\"M57.5 37.6 L75.5 45.6 Q75.5 58.6 66.5 58.6 Q57.5 58.6 57.5 37.6Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"66.5\" cy=\"50.2\" rx=\"4.9\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"65.2\" cy=\"48.5\" r=\"1.25\" fill=\"#fff\"/><path d=\"M58.5 32.6 Q66.5 35.1 74.5 37.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><path d=\"M86 41.7 L104 33.7 Q104 54.7 95 54.7 Q86 54.7 86 41.7Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"46.300000000000004\" rx=\"4.9\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"93.7\" cy=\"44.6\" r=\"1.25\" fill=\"#fff\"/><path d=\"M87 33.7 Q95 31.200000000000003 103 28.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "touched": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.8\" ry=\"13.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"66.5\" cy=\"48.7\" rx=\"6\" ry=\"8.2\" fill=\"#1D140A\"/><circle cx=\"64.3\" cy=\"45.5\" r=\"2.4\" fill=\"white\"/><circle cx=\"69.2\" cy=\"51.9\" r=\"1.4\" fill=\"white\"/><path d=\"M61.5 57.6 Q66.5 55.6 71.5 57.6\" fill=\"none\" stroke=\"#83C5DE\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M58.5 34.6 Q66.5 32.6 74.5 30.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.8\" ry=\"13.2\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"95\" cy=\"44.800000000000004\" rx=\"6\" ry=\"8.2\" fill=\"#1D140A\"/><circle cx=\"92.8\" cy=\"41.6\" r=\"2.4\" fill=\"white\"/><circle cx=\"97.7\" cy=\"48.0\" r=\"1.4\" fill=\"white\"/><path d=\"M90 53.7 Q95 51.7 100 53.7\" fill=\"none\" stroke=\"#83C5DE\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M103 52.7 Q100.0 56.900000000000006 100.9 58.7 Q103 61.1 105.1 58.7 Q106.0 56.900000000000006 103 52.7Z\" fill=\"#83C5DE\" stroke=\"#487C89\" stroke-width=\".8\"/><circle cx=\"102.28\" cy=\"56.6\" r=\"0.57\" fill=\"#fff\"/><path d=\"M87 26.700000000000003 Q95 28.700000000000003 103 30.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "embarrassed": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"8.5\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"68.2\" cy=\"50.300000000000004\" rx=\"4.5\" ry=\"6.0\" fill=\"#1D140A\"/><circle cx=\"66.60000000000001\" cy=\"47.50000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M58.5 32.6 Q66.5 33.1 74.5 33.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><g stroke=\"#C92C38\" stroke-width=\"1.3\" opacity=\".8\" stroke-linecap=\"round\"><path d=\"M60.5 62.6l-1 4M65.5 62.6l-1 4M70.5 61.6l-1 4\"/></g><ellipse cx=\"95\" cy=\"42.7\" rx=\"8.5\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"93.3\" cy=\"46.400000000000006\" rx=\"4.5\" ry=\"6.0\" fill=\"#1D140A\"/><circle cx=\"91.7\" cy=\"43.60000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M87 28.700000000000003 Q95 29.200000000000003 103 29.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><g stroke=\"#C92C38\" stroke-width=\"1.3\" opacity=\".8\" stroke-linecap=\"round\"><path d=\"M89 58.7l-1 4M94 58.7l-1 4M99 57.7l-1 4\"/></g>",
  "impatient": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.2\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"68.4\" cy=\"42.300000000000004\" rx=\"4.8\" ry=\"5.6\" fill=\"#1D140A\"/><circle cx=\"66.80000000000001\" cy=\"39.50000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M58.5 32.6 Q66.5 32.6 74.5 32.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><path d=\"M57.5 50.6 Q66.5 53.6 75.5 50.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.2\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"96.9\" cy=\"38.400000000000006\" rx=\"4.8\" ry=\"5.6\" fill=\"#1D140A\"/><circle cx=\"95.30000000000001\" cy=\"35.60000000000001\" r=\"1.8\" fill=\"#fff\"/><path d=\"M87 28.700000000000003 Q95 28.700000000000003 103 28.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><path d=\"M86 46.7 Q95 49.7 104 46.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"1.8\" stroke-linecap=\"round\"/>",
  "sleepy": "<path d=\"M57.5 48.6 L75.5 48.6 Q75.5 58.6 66.5 58.6 Q57.5 58.6 57.5 48.6Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"65.5\" cy=\"53.1\" rx=\"4.1\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"64.2\" cy=\"51.4\" r=\"1.25\" fill=\"#fff\"/><path d=\"M57.5 48.6 Q66.5 45.6 75.5 48.6\" stroke=\"#2B1D0E\" stroke-width=\"2\" fill=\"none\"/><path d=\"M86 44.7 L104 44.7 Q104 54.7 95 54.7 Q86 54.7 86 44.7Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"94\" cy=\"49.2\" rx=\"4.1\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"92.7\" cy=\"47.5\" r=\"1.25\" fill=\"#fff\"/><path d=\"M86 44.7 Q95 41.7 104 44.7\" stroke=\"#2B1D0E\" stroke-width=\"2\" fill=\"none\"/>",
  "relieved": "<path d=\"M58.5 45.6 Q66.5 53.6 74.5 45.6\" stroke=\"#2B1D0E\" stroke-width=\"3.0\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M58.5 36.6 Q66.5 35.6 74.5 36.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><path d=\"M87 41.7 Q95 49.7 103 41.7\" stroke=\"#2B1D0E\" stroke-width=\"3.0\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M87 32.7 Q95 31.700000000000003 103 32.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "proud": "<path d=\"M57.5 39.6 L75.5 41.6 Q75.5 58.6 66.5 58.6 Q57.5 58.6 57.5 39.6Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"67.5\" cy=\"45.800000000000004\" rx=\"5\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"66.2\" cy=\"44.1\" r=\"1.25\" fill=\"#fff\"/><path d=\"M58.5 31.6 Q66.5 30.1 74.5 30.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/><path d=\"M86 37.7 L104 35.7 Q104 54.7 95 54.7 Q86 54.7 86 37.7Z\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><ellipse cx=\"96.0\" cy=\"41.900000000000006\" rx=\"5\" ry=\"4.3\" fill=\"#1D140A\"/><circle cx=\"94.7\" cy=\"40.2\" r=\"1.25\" fill=\"#fff\"/><path d=\"M87 27.700000000000003 Q95 26.200000000000003 103 26.700000000000003\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\"/>",
  "look-left": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"63.4\" cy=\"47.9\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"61.8\" cy=\"45.1\" r=\"1.8\" fill=\"#fff\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"91.9\" cy=\"44.0\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"90.30000000000001\" cy=\"41.2\" r=\"1.8\" fill=\"#fff\"/>",
  "look-right": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"69.6\" cy=\"47.9\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"68.0\" cy=\"45.1\" r=\"1.8\" fill=\"#fff\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"98.1\" cy=\"44.0\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"96.5\" cy=\"41.2\" r=\"1.8\" fill=\"#fff\"/>",
  "look-up": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"67.1\" cy=\"43.0\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"65.5\" cy=\"40.2\" r=\"1.8\" fill=\"#fff\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"95.6\" cy=\"39.1\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"94.0\" cy=\"36.300000000000004\" r=\"1.8\" fill=\"#fff\"/>",
  "look-down": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"66.9\" cy=\"50.300000000000004\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"65.30000000000001\" cy=\"47.50000000000001\" r=\"1.8\" fill=\"#fff\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.3\" ry=\"12.6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.9\"/><ellipse cx=\"95.4\" cy=\"46.400000000000006\" rx=\"4.7\" ry=\"6.9\" fill=\"#1D140A\"/><circle cx=\"93.80000000000001\" cy=\"43.60000000000001\" r=\"1.8\" fill=\"#fff\"/>"
};
  const styl = `
.op-czas{position:fixed;z-index:45;left:calc(var(--op-w,460px) + 32px);top:calc(12px + env(safe-area-inset-top,0px));width:112px;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(43,29,14,.18));user-select:none;line-height:0}
.op-czas svg{display:block;width:100%;height:auto;overflow:visible}
.op-czas[hidden],body:not(.op-open) .op-czas{display:none!important}
.op-czas[data-ruch="1"][data-mrug="1"] .eyes{transform-box:fill-box;transform-origin:center;animation:op-czas-mrug 6s ease infinite}
@keyframes op-czas-mrug{0%,91%,95%,100%{transform:scaleY(1)}93%{transform:scaleY(.08)}}
@media(max-width:760px){.op-czas{left:max(12px,env(safe-area-inset-left,0px));top:calc(64px + env(safe-area-inset-top,0px));width:100px}body:has(.op-card[data-w="duza"]) .op-czas{left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));width:82px}}
@media(max-width:360px){body:has(.op-card[data-w="duza"]) .op-czas{width:68px}}
@media(max-width:760px) and (max-height:440px){.op-czas{width:80px}}
body.no-anim .op-czas .eyes{animation:none!important}
@media(prefers-reduced-motion:reduce){.op-czas .eyes{animation:none!important}}
`;
  /* Jawne daty redakcyjne z opisów kroków. Nie wyciągamy przypadkowych cyfr ze zdjęć, statystyk ani legend. */
  const DATY = new Map([
    ["Miasto, które narysowano",[1580,"focus"]],
    ["Miasto w lesie",[1925,"curious"]],
    ["Miasto dla huty",[1949,"focus"]],
    ["Osiedla od A do Z",[1951,"proud"]],
    ["Jedno miasto, dwa państwa",[1920,"thinking"]],
    ["Przedmieście, które stało się miastem",[1945,"thinking"]],
    ["Starówka, której nie ma",[1945,"sad"]],
    ["Jezioro w kranie",[1956,"curious"]],
    ["Kaskada z jednym stopniem",[1970,"thinking"]],
    ["Rzeka, która wybrała sobie wyjście",[1840,"curious"]],
    ["Ujście wykopane łopatami",[1895,"focus"]],
    ["Lew w wozie cyrkowym",[1865,"curious"]],
    ["Afryka pod wodą",[2014,"curious"]],
    ["Prezent dla kręglarza",[1871,"happy"]],
    ["Zoo założone w szkole",[1918,"happy"]],
    ["Bez krat i fosy",[1996,"curious"]],
    ["Woda w zoo",[1997,"sad"]],
    ["Dzwon, na który czekał król",[1521,"proud"]],
    ["Rodzina, która odlewa dzwony",[1808,"focus"]],
    ["Dzwonnica, która się przewraca",[1598,"thinking"]],
    ["Garnek w kropki",[1844,"proud"]],
    ["Kwiaty z Włocławka",[1873,"curious"]],
    ["Muzyka drewnianych klocków",[1899,"focus"]],
    ["Pawilon z wikliny",[2005,"proud"]],
    ["Król, który uciekł z pracy",[1574,"thinking"]],
    ["Władca w chłopskiej sukmanie",[1734,"fear",true]],
    ["Światło z ropy",[1853,"focus"]],
    ["Tlen w szklance",[1883,"curious"]],
    ["Wózek z fabryki samolotów",[1971,"thinking"]],
    ["Niedziela Palmowa: pucheroki",[1780,"curious"]],
    ["Palma wyższa niż blok",[1958,"happy"]],
    ["Boże Ciało: dywan przez całą wieś",[2021,"proud"]],
    ["Kocioł czarownic",[1973,"proud"]],
    ["Stadion z gruzów Warszawy",[1955,"focus"]],
    ["Cztery miasta na EURO",[2012,"happy"]],
    ["Wieś, która grała z najlepszymi",[2015,"proud"]],
    ["Pierwszy mistrz świata",[1973,"proud"]],
    ["Pierwszy sztuczny lód",[1930,"curious"]],
    ["Mistrzostwa pod gołym niebem",[1931,"curious"]],
    ["Cud w Spodku",[1976,"happy"]],
    ["Poczta z nieba",[1918,"focus"]],
    ["Szybowce i góry",[1929,"curious"]],
    ["Tu powstają samoloty",[1920,"focus"]],
    ["Fabryki z lasu",[1936,"focus"]],
    ["Marzenie na czterech kołach",[1973,"happy"]],
    ["Słodka mapa",[1851,"curious"]],
    ["Miedź spod Lubina",[1957,"focus"]],
    ["Noc, w której podniesiono szlabany",[2007,"relieved"]],
    ["Hotel pianisty i premiera",[1901,"curious"]],
    ["Grand Hotel przy molo",[1927,"curious"]],
    ["Woodstock, który wędruje",[1995,"happy"]],
    ["Lotnisko pełne muzyki",[2002,"happy"]],
    ["Miasto narysowane na nowo",[1950,"focus"]],
    ["Najpierw było piwo",[1629,"curious"]],
    ["Dwoje architektów, jedno miasto",[1951,"focus"]],
    ["Autobus na szelkach",[1982,"curious"]],
    ["Maluch z Tychów",[1975,"proud"]],
    ["Miasto z 41 kawałków",[2018,"thinking"]],
    ["Jeden rower na czterdzieści gmin",[2024,"happy"]],
    ["Najpierw spróbował Kraków",[2008,"focus"]],
    ["Wrocław jeździ cały rok",[2011,"happy"]],
    ["Veturilo znaczy pojazd",[2012,"curious"]],
    ["Opera w lesie",[1909,"curious"]],
    ["Góra lodowa w Szczecinie",[2014,"proud"]],
    ["Chopin w uzdrowisku",[1826,"curious"]],
    ["Dotknij i sprawdź",[2010,"curious"]],
    ["Gwiazdy nad Śląskiem",[1955,"curious"]],
    ["Złotoryja była pierwsza",[1211,"curious"]],
    ["Kraków zaczyna od nowa",[1257,"focus"]],
    ["Córki też dziedziczą",[1233,"thinking"]],
    ["Straszydło na spacerze",[2021,"happy"]],
    ["Pomocnicy boga wina",[2010,"happy"]],
    ["Radia z mosiądzu",[2018,"curious"]],
    ["Cukier z buraka",[1801,"thinking"]],
    ["Wafel dla Islandii",[1955,"curious"]],
    ["Kawa bez kawy",[1818,"curious"]],
    ["Ostatnia taka krowa",[1627,"sad"]],
    ["Kot sławniejszy od zamku",[2023,"happy"]],
    ["Zegar, który wie wszystko",[1464,"focus"]],
    ["Zawsze o 11.15",["1939–1974","touched"]],
    ["Królewskie polowania",[1918,"thinking"]],
    ["Ślązacy w Bieszczadach",[1963,"happy"]],
    ["Kopuła nad Katowicami",["1900–1939","neutral"]],
    ["Pomnik za straganami",[1990,"touched"]],
    ["Sierpniowy ogień",[2026,"sad"]],
    ["Dwie wieże w Bytomiu",[1938,"sad"]],
    ["Szachownica pod ziemią",[2023,"thinking"]],
    ["Forteca nad Odrą",[1866,"focus"]],
    ["Zamek wodny",[1909,"curious"]],
    ["Spacer pod wodą",[1934,"curious"]],
    ["Kielich bez wody",[1996,"happy"]],
    ["Książę sprzedaje Oświęcim",[1454,"thinking"]],
    ["Gmach jak twierdza",[1929,"curious"]],
    ["Piramidy w Beskidach",[1967,"curious"]],
    ["Mapa do góry nogami",[1561,"thinking"]],
    ["Tajna mapa króla",[1746,"focus"]],
    ["Tama z dębami",[1736,"curious"]],
    ["Góra, która ruszyła",[1967,"thinking"]],
    ["Czekolada między hutami",[1922,"happy"]],
    ["Statkiem z Gliwic",[1939,"curious"]],
    ["Największy kapelusz",[2006,"happy"]],
    ["Bitwa o świętą górę",[1921,"fear",true]],
    ["Król, który uciekł z bitwy",[1741,"fear",true]],
    ["Grudzień pod Lutynią",[1757,"fear",true]],
    ["Klęska pod Kunowicami",[1759,"fear",true]],
    ["Pożar w dniu otwarcia",[1895,"sad"]],
    ["Telewizor z Bytkowa",[1957,"curious"]],
    ["Kolęda jak polonez",[1792,"curious"]],
    ["Królowie na ulicach",[2009,"happy"]],
    ["Most bez nitów",[1929,"focus"]],
    ["Kamienne łuki dla pociągu",[1846,"proud"]],
    ["Jadwiga, król Polski",[1384,"curious"]],
    ["Pierwszy supersam",[1962,"curious"]],
    ["Pociąg do pracy",[1927,"focus"]],
    ["Obwarzanek starszy niż Ameryka",[1394,"curious"]],
    ["Pierniki z Torunia",[1380,"curious"]],
    ["Pierwsi na świecie w obronie kozicy",[1868,"proud"]],
    ["Pierwsza kopalnia ropy na świecie",[1854,"focus"]],
    ["Miejscowość, która zaczęła się zapadać",[1977,"sad"]],
    ["Pierwszy na świecie bez nitów",[1929,"focus"]],
    ["Ucho na gwiazdy",[1992,"curious"]],
    ["Dwóch Polaków w kosmosie",[2025,"proud"]],
    ["Szmaragd w miejscu kopalni",[1925,"thinking"]],
    ["Miasto z rybackiej wioski",[1926,"proud"]],
    ["Węgiel jedzie nad morze",[1933,"focus"]],
    ["Stalowa wola narodu",[1937,"focus"]],
    ["Luxtorpedą do Zakopanego",[1936,"curious"]],
    ["Na szczyt w 227 dni",[1936,"focus"]],
    ["Wyższy niż w Rio",[2010,"curious"]],
    ["Powódź tysiąclecia",[1997,"sad"]],
    ["Zbiornik, który czekał na falę",[2024,"relieved"]],
    ["Największy pożar lasu",[1992,"sad"]],
    ["Noc, w której położył się las",[2017,"sad"]],
    ["Gorące źródło na równinie",[2008,"curious"]],
    ["Pół kilometra w morze",[1827,"curious"]],
    ["Miasteczko aniołów",[1869,"sad"]],
    ["Elektrownia jak katedra",[1920,"focus"]],
    ["Miasto, którego nie było na mapie",[1992,"thinking"]],
    ["Zamek na 55 koni",[1565,"curious"]],
    ["Spakuj wóz na wojnę",[1521,"focus"]],
    ["Rynek ma cztery rogi",[1565,"curious"]],
    ["Radio za worek kaszy",[1959,"happy"]],
    ["Profesor od ziemi",[1852,"curious"]],
    ["Tajemnica pałacowych płytek",[1910,"focus"]],
    ["Kamień z kosmosu",[2018,"curious"]],
    ["Fortepian i patyki",[1927,"curious"]],
    ["Wieś z kłopotliwą nazwą",[1382,"thinking"]],
    ["Gęsi w butach ze smoły",[1914,"curious"]],
    ["Dwanaście lat ciszy",[2012,"sad"]],
    ["Przystanek zabrał nazwę",[2024,"thinking"]],
    ["Strzelce i szarża",[1863,"fear",true]],
    ["Gabinet Iluzji",[1899,"curious"]],
    ["Ukłon z ekranu",[1903,"happy"]],
    ["Najstarsze w Królestwie",[1909,"proud"]],
    ["Dworzec, hotel i pustka",[1879,"focus"]],
    ["Pociąg dla uczniów",[1894,"happy"]],
    ["Osiemnaście głosów",[1902,"thinking"]]
  ]);
  /* Opisy bez konkretnego roku mogą mieć jawny kontekst teraźniejszy lub udokumentowane stulecie. */
  const KONTEKST = new Map([
    ["Kraj pełen wysp",["Dziś","Świnoujście leży na","curious"]],
    ["Największa polska wyspa",["Dziś","jest największą wyspą w Polsce","curious"]],
    ["Wyspa na dwa kraje",["Dziś","Większość Uznamu należy do Niemiec","thinking"]],
    ["Dwa potoki pod Baranią Górą",["Dziś","zaczyna się od dwóch górskich potoków","curious"]],
    ["Miasto na siedmiu wzgórzach",["Dziś","Sandomierz stoi wysoko nad rzeką","curious"]],
    ["Dziki brzeg w środku stolicy",["Dziś","Lewy brzeg Wisły w Warszawie","curious"]],
    ["Tu kończy się Wisła",["Dziś","Rzeka przynosi piasek","thinking"]],
    ["Gdzie je zobaczyć",["Dziś","W Jankowicach jest rezerwat Żubrowisko","happy"]],
    ["Królowa wiatru",["Dziś","Na Śnieżce silny wiatr wieje","curious"]],
    ["Zegar z jednym palcem",["XV w.","Pochodzi z XV wieku","thinking"]],
    ["Klasztor na skale",["XI w.","Benedyktyni przyszli tu w XI w.","curious"]]
  ]);
  const znanyRok = r => Number.isInteger(r) && r >= 1 && r <= 9999 ? String(r) : typeof r === "string" && /^(Dziś|Schemat|[IVX]{1,6} w\.|[0-9]{1,4}–[0-9]{1,4}|[0-9]{1,4} \/ dziś)$/.test(r) ? r : "";
  /* Oczy szeroko otwarte i przestraszone są zastrzeżone dla jawnie oznaczonego konfliktu zbrojnego.
     Brak oznaczenia nigdy nie jest zgodą na taką minę (także w przyszłych symulacjach). */
  function minaCzasu(d) {
    if (d?.konflikt !== true) { if (d?.mina === "fear") return "sad"; if (d?.mina === "wow") return "curious"; }
    return d?.mina;
  }
  window.OPOWIESCI_CZAS_KROK = (st, step) => {
    const q = DATY.get(step?.title), tekst = step?.k?.t, k = KONTEKST.get(step?.title);
    if (typeof tekst !== "string") return;
    if (!q && k && tekst.includes(k[1])) return { rok: k[0], mina: k[2], konflikt: false };
    // Jeżeli redaktor zmienił datę lub usunął ją z opisu, nie pokazuj starej.
    if (!q || !String(q[0]).split("–").every(rok => new RegExp("(^|\\D)" + rok + "(?!\\d)").test(tekst))) return;
    const d = { rok: q[0], mina: q[1], konflikt: q[2] === true };
    return { ...d, mina: minaCzasu(d) };
  };
  window.OPOWIESCI_CZAS = function (map) {
    let box, etykieta, oczy, ostatniaMina = "", ostatniRok = "", gra = false;
    function utworz() {
      if (!document.getElementById("op-czas-styl")) {
        const s = document.createElement("style"); s.id = "op-czas-styl"; s.textContent = styl; document.head.append(s);
      }
      box = document.createElement("div"); box.className = "op-czas"; box.setAttribute("role", "img"); box.innerHTML = SVG;
      etykieta = box.querySelector(".year"); oczy = box.querySelector(".eyes"); document.body.append(box);
    }
    function spojrzenie(p) {
      if (!Array.isArray(p) || p.length < 2 || !p.slice(0,2).every(Number.isFinite) || typeof map?.project !== "function") return "curious";
      const pkt = map.project(p), m = map.getContainer?.().getBoundingClientRect?.(), b = box.getBoundingClientRect();
      const dx = pkt.x + (m?.left || 0) - (b.left + b.width / 2), dy = pkt.y + (m?.top || 0) - (b.top + b.height / 3);
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return "curious";
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return "curious";
      return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "look-left" : "look-right") : (dy < 0 ? "look-up" : "look-down");
    }
    function ruch(on) { gra = !!on; if (box) box.dataset.ruch = gra ? "1" : "0"; }
    function pokaz(d) {
      const rok = znanyRok(d?.rok);
      if (!rok) { if (box) box.hidden = true; return; }
      if (!box) utworz();
      box.hidden = false; box.dataset.ruch = gra ? "1" : "0";
      const m0 = minaCzasu(d), m = d?.punkt && (!m0 || m0 === "curious") ? spojrzenie(d.punkt) : m0;
      const mina = Object.hasOwn(OCZY, m) ? m : "neutral";
      if (mina !== ostatniaMina) {
        oczy.innerHTML = OCZY[mina]; ostatniaMina = mina;
        box.dataset.mina = mina; box.dataset.mrug = /^(neutral|curious|look-)/.test(mina) ? "1" : "0";
      }
      if (rok !== ostatniRok) {
        etykieta.textContent = rok; etykieta.setAttribute("font-size", rok.length > 7 ? "17" : rok.length > 4 ? "21" : "26");
        box.setAttribute("aria-label", rok === "Dziś" ? "Czas opowieści: dziś" : "Czas opowieści: " + rok); ostatniRok = rok;
      }
    }
    function stop() { box?.remove(); box = etykieta = oczy = null; gra = false; ostatniRok = ostatniaMina = ""; }
    return { pokaz, ruch, stop };
  };
})();
