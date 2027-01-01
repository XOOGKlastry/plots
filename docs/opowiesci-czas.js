/* Strażnik czasu (01A): SVG Polandballa, spójne oczy uważnego przewodnika.
   Źródło czasu: odtwarzacz symulacji albo jawna data opisu.
   Metadane wybierają odpowiednią emocję, nie losujemy min ani osobnego zegara. */
(function () {
  "use strict";
  const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 170 138\" width=\"170\" height=\"138\" role=\"img\" aria-hidden=\"true\"><defs><clipPath id=\"clipopTime\"><circle cx=\"82\" cy=\"52\" r=\"44\"/></clipPath><radialGradient id=\"whiteopTime\" cx=\".3\" cy=\".2\" r=\".92\"><stop offset=\"0\" stop-color=\"#fffefb\"/><stop offset=\".68\" stop-color=\"#FFFDF6\"/><stop offset=\"1\" stop-color=\"#d9d3c8\"/></radialGradient><radialGradient id=\"redopTime\" cx=\".26\" cy=\".18\" r=\"1\"><stop offset=\"0\" stop-color=\"#FF5750\"/><stop offset=\".40\" stop-color=\"#E23B3B\"/><stop offset=\"1\" stop-color=\"#A91E28\"/></radialGradient><linearGradient id=\"frontopTime\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#487C89\"/><stop offset=\"1\" stop-color=\"#2B5468\"/></linearGradient><linearGradient id=\"screenopTime\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#E1E3D8\"/><stop offset=\".24\" stop-color=\"#FFFDF6\"/><stop offset=\"1\" stop-color=\"#F6F2E6\"/></linearGradient></defs><ellipse cx=\"85\" cy=\"133\" rx=\"66\" ry=\"3.3\" fill=\"#2B1D0E\" opacity=\".13\"/><g class=\"head\"><g clip-path=\"url(#clipopTime)\"><circle cx=\"82\" cy=\"52\" r=\"44\" fill=\"url(#whiteopTime)\"/><path d=\"M29 56 Q83 61 135 45 L137 109 L29 110Z\" fill=\"url(#redopTime)\"/><path d=\"M49 21 Q66 8 88 12\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".8\"/></g><circle cx=\"82\" cy=\"52\" r=\"44\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.4\"/><g class=\"eyes\"></g></g><g class=\"akcesorium\" aria-hidden=\"true\"></g><g class=\"clock\"><path d=\"M15 81 Q15 70 26 70 H141 Q151 70 156 78 L163 87 V117 Q163 125 153 126 H32 L18 115Z\" fill=\"#233E4A\" stroke=\"#2B1D0E\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M24 70 H142 Q150 70 156 78 L163 87 H33 L15 81 Q15 73 24 70Z\" fill=\"#6C98A1\" stroke=\"#2B1D0E\" stroke-width=\"2\" stroke-linejoin=\"round\"/><rect x=\"7\" y=\"80\" width=\"146\" height=\"43\" rx=\"9\" fill=\"url(#frontopTime)\" stroke=\"#2B1D0E\" stroke-width=\"3.1\"/><path d=\"M15 88 H143\" stroke=\"#A3C1C1\" stroke-width=\"1.25\" opacity=\".65\" stroke-linecap=\"round\"/><rect x=\"15\" y=\"88\" width=\"130\" height=\"29\" rx=\"5.5\" fill=\"#172F39\" stroke=\"#1D3033\" stroke-width=\"1.5\"/><rect x=\"18\" y=\"90\" width=\"124\" height=\"25\" rx=\"4\" fill=\"url(#screenopTime)\"/><text class=\"year\" x=\"80\" y=\"111.5\" text-anchor=\"middle\" font-family=\"Inter,DejaVu Sans,sans-serif\" font-weight=\"800\" font-size=\"23.5\" fill=\"#254B5D\" style=\"font-variant-numeric:tabular-nums\"></text><circle cx=\"23\" cy=\"102\" r=\"1.5\" fill=\"#8DB1A1\"/><circle cx=\"137\" cy=\"102\" r=\"1.5\" fill=\"#8DB1A1\"/></g></svg>";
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
  // Dodatkowe miny edukacyjne i ukośne spojrzenia, bez zmiany geometrii kuli.
  Object.assign(OCZY, {
  "ciekawy-ukos": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"64.5\" cy=\"46.6\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"62.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 28.6 Q66.5 28.6 74.5 32.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"9\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"93\" cy=\"43.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"91.4\" cy=\"41.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 30.7 Q95 27.7 103 28.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "badacz": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"68.5\" cy=\"46.6\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"66.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 41.6 Q66.5 37.6 74.5 41.6\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M58.5 32.6 Q66.5 32.6 74.5 36.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"97\" cy=\"41.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95.4\" cy=\"39.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 35.7 Q95 31.7 103 35.7\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M87 30.7 Q95 26.7 103 26.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "zachwyt-spokojny": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"67.5\" cy=\"44.2\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"65.9\" cy=\"42.1\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"96\" cy=\"40.3\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"94.4\" cy=\"38.2\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><polygon points=\"111.0,25.0 112.0,27.6 114.8,27.8 112.7,29.5 113.4,32.2 111.0,30.8 108.6,32.2 109.3,29.5 107.2,27.8 110.0,27.6\" fill=\"#E9B450\" stroke=\"#2B1D0E\" stroke-width=\".55\"/>",
  "slucha": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"64.5\" cy=\"46.6\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"62.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 32.6 Q66.5 29.6 74.5 30.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"93\" cy=\"42.7\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"91.4\" cy=\"40.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 28.7 Q95 28.7 103 32.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M116 44 Q121 40 116 36\" fill=\"none\" stroke=\"#699496\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "zaduma": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"65.5\" cy=\"47.6\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"63.9\" cy=\"45.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 41.6 Q66.5 37.6 74.5 41.6\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M58.5 36.6 Q66.5 32.6 74.5 32.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"94\" cy=\"43.7\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"92.4\" cy=\"41.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 37.7 Q95 33.7 103 37.7\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M87 28.7 Q95 28.7 103 32.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "nostalgia": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"9\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"65.5\" cy=\"45.2\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"63.9\" cy=\"43.1\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 32.6 Q66.5 31.6 74.5 34.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"9\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"94\" cy=\"41.3\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"92.4\" cy=\"39.2\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 31.7 Q95 27.7 103 27.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"62\" cy=\"60\" rx=\"5\" ry=\"1.5\" fill=\"#A6C6C9\" stroke=\"none\" stroke-width=\"0\"/>",
  "eureka": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"67.5\" cy=\"44.6\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"65.9\" cy=\"42.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"11\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"96\" cy=\"40.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"94.4\" cy=\"38.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><polygon points=\"110.0,20.0 111.3,23.2 114.8,23.5 112.1,25.7 112.9,29.0 110.0,27.2 107.1,29.0 107.9,25.7 105.2,23.5 108.7,23.2\" fill=\"#F5C45A\" stroke=\"#2B1D0E\" stroke-width=\".55\"/><polygon points=\"119.0,30.0 119.8,31.9 121.9,32.1 120.3,33.4 120.8,35.4 119.0,34.3 117.2,35.4 117.7,33.4 116.1,32.1 118.2,31.9\" fill=\"#F5C45A\" stroke=\"#2B1D0E\" stroke-width=\".55\"/>",
  "zadowolony": "<path d=\"M58.5 49.6 Q66.5 35.6 74.5 49.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"96\" cy=\"41.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"94.4\" cy=\"39.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/>",
  "rozbawiony": "<path d=\"M58.5 49.6 Q66.5 35.6 74.5 49.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M87 45.7 Q95 31.7 103 45.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M57 55 Q63 59 69 55 M88 51 Q94 55 100 51\" fill=\"none\" stroke=\"#B82E35\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "usmiech-dumny": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"68.5\" cy=\"45.6\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"66.9\" cy=\"43.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 33.6 Q66.5 32.6 74.5 35.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"9\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"97\" cy=\"41.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95.4\" cy=\"39.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 27.7 Q95 27.7 103 31.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><polygon points=\"110.0,24.2 111.0,26.6 113.6,26.8 111.6,28.5 112.2,31.1 110.0,29.7 107.8,31.1 108.4,28.5 106.4,26.8 109.0,26.6\" fill=\"#F5C45A\" stroke=\"#2B1D0E\" stroke-width=\".55\"/>",
  "determinacja": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"68.5\" cy=\"46.6\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"66.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 31.6 Q66.5 32.6 74.5 37.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"97\" cy=\"42.7\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95.4\" cy=\"40.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 33.7 Q95 28.7 103 27.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "odleglosc": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"7\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"68.5\" cy=\"46.6\" rx=\"5\" ry=\"4.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"66.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 42.6 Q66.5 38.6 74.5 42.6\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"7\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"97\" cy=\"42.7\" rx=\"5\" ry=\"4.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95.4\" cy=\"40.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 38.7 Q95 34.7 103 38.7\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "zmeczony": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"66.5\" cy=\"46.6\" rx=\"5\" ry=\"3.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"64.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 43.6 Q66.5 39.6 74.5 43.6\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M58.5 37.6 Q66.5 34.6 74.5 35.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"6\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"5\" ry=\"3.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"93.4\" cy=\"40.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 39.7 Q95 35.7 103 39.7\" fill=\"none\" stroke=\"#84766B\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M87 31.7 Q95 30.7 103 33.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "wiatr": "<path d=\"M58.5 41.6 L72.5 46.6 L58.5 51.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M103 37.7 L89 42.7 L103 47.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M37 33 Q44 29 49 32 M115 62 Q122 58 128 60\" fill=\"none\" stroke=\"#729DA7\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "spokoj": "<path d=\"M58.5 45.6 Q66.5 52.6 74.5 45.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M87 41.7 Q95 48.7 103 41.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"3.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "wspolczucie": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"9\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"65.5\" cy=\"47.6\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"63.9\" cy=\"45.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 36.6 Q66.5 31.6 74.5 30.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"9\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"94\" cy=\"43.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"92.4\" cy=\"41.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 26.7 Q95 27.7 103 32.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"102\" cy=\"58.4\" rx=\"2\" ry=\"3.4\" fill=\"#8CC9D8\" stroke=\"none\" stroke-width=\"0\"/>",
  "czeka": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"8\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"66.5\" cy=\"46.6\" rx=\"5\" ry=\"5.8\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"64.9\" cy=\"44.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"96\" cy=\"42.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"94.4\" cy=\"40.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 28.7 Q95 26.7 103 28.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "patrzy-na-mape": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"67.5\" cy=\"48.6\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"65.9\" cy=\"46.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M58.5 34.6 Q66.5 30.6 74.5 30.6\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"10\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"96\" cy=\"44.7\" rx=\"5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"94.4\" cy=\"42.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><path d=\"M87 27.7 Q95 26.7 103 29.7\" fill=\"none\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  "look-up-left": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"63.7\" cy=\"43.6\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"62.1\" cy=\"41.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"92.2\" cy=\"39.7\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"90.6\" cy=\"37.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/>",
  "look-up-right": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"69.3\" cy=\"43.6\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"67.7\" cy=\"41.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"97.8\" cy=\"39.7\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"96.2\" cy=\"37.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/>",
  "look-down-left": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"63.7\" cy=\"49.6\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"62.1\" cy=\"47.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"92.2\" cy=\"45.7\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"90.6\" cy=\"43.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/>",
  "look-down-right": "<ellipse cx=\"66.5\" cy=\"46.6\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"69.3\" cy=\"49.6\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"67.7\" cy=\"47.5\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"9.4\" ry=\"12\" fill=\"#fff\" stroke=\"#2B1D0E\" stroke-width=\"2.7\"/><ellipse cx=\"97.8\" cy=\"45.7\" rx=\"4.5\" ry=\"6.6\" fill=\"#21170E\" stroke=\"none\" stroke-width=\"0\"/><ellipse cx=\"96.2\" cy=\"43.6\" rx=\"1.65\" ry=\"1.65\" fill=\"#fff\" stroke=\"none\" stroke-width=\"0\"/>"
});
  // Jedna geometria oczu i wspólna kreska: niezależnie od kierunku patrzenia.
  // Normalna, ciekawa i ucieszona twarz nie ma brwi; dodajemy je wyłącznie
  // przy smutku, strachu i zaskoczeniu w jawnej historii konfliktu.
  const kierunki = {
    "look-left": [-2.7, 0], "look-right": [2.7, 0],
    "look-up": [0, -2.7], "look-down": [0, 2.7],
    "look-up-left": [-2, -2.5], "look-up-right": [2, -2.5],
    "look-down-left": [-2, 2.5], "look-down-right": [2, 2.5]
  };
  const otwarteOczy = (dx = 0, dy = 0, radosne = false, powazne = false) => [[66.5,46.6],[95,42.7]].map(([x,y],i) => {
    const n = v => +v.toFixed(2), a = n(x+dx), b = n(y+dy);
    const r = radosne ? 5.55 : 4.9, ry = radosne ? 7.25 : 6.8;
    const brew = powazne ? `<path d="M${n(x-7)} ${n(y-(i ? 16 : 14))} Q${x} ${n(y-18)} ${n(x+7)} ${n(y-(i ? 14 : 16))}" fill="none" stroke="#2B1D0E" stroke-width="2.1" stroke-linecap="round"/>` : "";
    return `<ellipse cx="${x}" cy="${y}" rx="9.3" ry="12.1" fill="#fff" stroke="#2B1D0E" stroke-width="2.8"/><ellipse cx="${a}" cy="${b}" rx="${r}" ry="${ry}" fill="#1D140A"/><circle cx="${n(a-1.6)}" cy="${n(b-2.55)}" r="1.85" fill="#fff"/>${brew}`;
  }).join("");
  OCZY.neutral = otwarteOczy(0, .7);
  OCZY.curious = otwarteOczy(1.7, -.2);
  OCZY.happy = otwarteOczy(0, -.2, true);
  OCZY.sad = otwarteOczy(0, 2.1, false, true);
  for (const [k,v] of Object.entries(kierunki)) OCZY[k] = otwarteOczy(...v);
  const radosne = new Set(["happy","delight","laugh","wink","relieved","proud",
    "eureka","zachwyt-spokojny","zadowolony","rozbawiony","usmiech-dumny","spokoj"]);
  const styl = `
.op-czas{position:fixed;z-index:45;left:calc(var(--op-w,460px) + 32px);top:calc(22px + env(safe-area-inset-top,0px));width:112px;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(43,29,14,.18));user-select:none;line-height:0}
.op-czas svg{display:block;width:100%;height:auto;overflow:visible}
.op-czas[data-bez-daty="1"] .clock,.op-czas[data-bez-daty="1"] svg>ellipse{display:none}
.op-czas .year{font-family:"Barlow Semi Condensed",var(--ui,system-ui),sans-serif;font-weight:600}
.op-czas[hidden],body:not(.op-open) .op-czas{display:none!important}
.op-czas:is([data-ruch="1"],[data-spokojnie="1"])[data-mrug="1"] .eyes{transform-box:fill-box;transform-origin:center;animation:op-czas-mrug 6s ease infinite}
@keyframes op-czas-mrug{0%,91%,95%,100%{transform:scaleY(1)}93%{transform:scaleY(.08)}}
@media(max-width:767px) and (min-height:501px){.op-czas{left:max(12px,env(safe-area-inset-left,0px));top:calc(72px + env(safe-area-inset-top,0px));width:100px}body:has(.op-card[data-w="duza"]) .op-czas{left:50%;transform:translateX(-50%);top:calc(18px + env(safe-area-inset-top,0px));width:82px}}
@media(max-width:360px){body:has(.op-card[data-w="duza"]) .op-czas{width:68px}}
@media(max-height:500px){.op-czas{width:70px;top:calc(14px + env(safe-area-inset-top,0px))}}
body.no-anim .op-czas .eyes{animation:none!important}
@media(prefers-reduced-motion:reduce){.op-czas .eyes{animation:none!important}}
`;
  /* Jawne daty redakcyjne z opisów kroków. Nie wyciągamy przypadkowych cyfr ze zdjęć, statystyk ani legend. */
  const DATY = new Map([
    ["Miasto, które narysowano",[1580,"patrzy-na-mape"]],
    ["Miasto w lesie",[1925,"odleglosc"]],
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
    ["Dzwon, na który czekał król",[1521,"slucha"]],
    ["Rodzina, która odlewa dzwony",[1808,"determinacja"]],
    ["Dzwonnica, która się przewraca",[1598,"thinking"]],
    ["Garnek w kropki",[1844,"proud"]],
    ["Kwiaty z Włocławka",[1873,"zadowolony"]],
    ["Muzyka drewnianych klocków",[1899,"focus"]],
    ["Pawilon z wikliny",[2005,"proud"]],
    ["Król, który uciekł z pracy",[1574,"thinking"]],
    ["Władca w chłopskiej sukmanie",[1734,"fear",true]],
    ["Światło z ropy",[1853,"eureka"]],
    ["Tlen w szklance",[1883,"badacz"]],
    ["Wózek z fabryki samolotów",[1971,"ciekawy-ukos"]],
    ["Niedziela Palmowa: pucheroki",[1780,"curious"]],
    ["Palma wyższa niż blok",[1958,"usmiech-dumny"]],
    ["Boże Ciało: dywan przez całą wieś",[2021,"proud"]],
    ["Kocioł czarownic",[1973,"proud"]],
    ["Stadion z gruzów Warszawy",[1955,"focus"]],
    ["Cztery miasta na EURO",[2012,"usmiech-dumny"]],
    ["Wieś, która grała z najlepszymi",[2015,"proud"]],
    ["Pierwszy mistrz świata",[1973,"proud"]],
    ["Pierwszy sztuczny lód",[1930,"curious"]],
    ["Mistrzostwa pod gołym niebem",[1931,"curious"]],
    ["Cud w Spodku",[1976,"zadowolony"]],
    ["Poczta z nieba",[1918,"focus"]],
    ["Szybowce i góry",[1929,"odleglosc"]],
    ["Tu powstają samoloty",[1920,"focus"]],
    ["Fabryki z lasu",[1936,"focus"]],
    ["Marzenie na czterech kołach",[1973,"happy"]],
    ["Słodka mapa",[1851,"curious"]],
    ["Miedź spod Lubina",[1957,"badacz"]],
    ["Miedziane miasta",[1957,"badacz"]],
    ["Noc, w której podniesiono szlabany",[2007,"relieved"]],
    ["Hotel pianisty i premiera",[1901,"curious"]],
    ["Grand Hotel przy molo",[1927,"curious"]],
    ["Woodstock, który wędruje",[1995,"rozbawiony"]],
    ["Lotnisko pełne muzyki",[2002,"slucha"]],
    ["Miasto narysowane na nowo",[1950,"focus"]],
    ["Najpierw było piwo",[1629,"curious"]],
    ["Dwoje architektów, jedno miasto",[1951,"patrzy-na-mape"]],
    ["Autobus na szelkach",[1982,"curious"]],
    ["Maluch z Tychów",[1975,"nostalgia"]],
    ["Miasto z 41 kawałków",[2018,"thinking"]],
    ["Jeden rower na czterdzieści gmin",[2024,"happy"]],
    ["Najpierw spróbował Kraków",[2008,"focus"]],
    ["Wrocław jeździ cały rok",[2011,"happy"]],
    ["Veturilo znaczy pojazd",[2012,"curious"]],
    ["Opera w lesie",[1909,"curious"]],
    ["Góra lodowa w Szczecinie",[2014,"proud"]],
    ["Chopin w uzdrowisku",[1826,"slucha"]],
    ["Dotknij i sprawdź",[2010,"badacz"]],
    ["Gwiazdy nad Śląskiem",[1955,"zachwyt-spokojny"]],
    ["Złotoryja była pierwsza",[1211,"curious"]],
    ["Kraków zaczyna od nowa",[1257,"focus"]],
    ["Córki też dziedziczą",[1233,"thinking"]],
    ["Straszydło na spacerze",[2021,"happy"]],
    ["Pomocnicy boga wina",[2010,"happy"]],
    ["Radia z mosiądzu",[2018,"curious"]],
    ["Cukier z buraka",[1801,"thinking"]],
    ["Wafel dla Islandii",[1955,"ciekawy-ukos"]],
    ["Kawa bez kawy",[1818,"curious"]],
    ["Ostatnia taka krowa",[1627,"sad"]],
    ["Kot sławniejszy od zamku",[2023,"rozbawiony"]],
    ["Zegar, który wie wszystko",[1464,"focus"]],
    ["Zawsze o 11.15",["1939–1974","sad"]],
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
    ["Piramidy w Beskidach",[1967,"ciekawy-ukos"]],
    ["Mapa do góry nogami",[1561,"patrzy-na-mape"]],
    ["Tajna mapa króla",[1746,"patrzy-na-mape"]],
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
    ["Kolęda jak polonez",[1792,"slucha"]],
    ["Królowie na ulicach",[2009,"happy"]],
    ["Most bez nitów",[1929,"focus"]],
    ["Kamienne łuki dla pociągu",[1846,"proud"]],
    ["Jadwiga, król Polski",[1384,"curious"]],
    ["Pierwszy supersam",[1962,"curious"]],
    ["Pociąg do pracy",[1927,"focus"]],
    ["Obwarzanek starszy niż Ameryka",[1394,"curious"]],
    ["Pierniki z Torunia",[1380,"zadowolony"]],
    ["Pierwsi na świecie w obronie kozicy",[1868,"proud"]],
    ["Pierwsza kopalnia ropy na świecie",[1854,"focus"]],
    ["Miejscowość, która zaczęła się zapadać",[1977,"sad"]],
    ["Pierwszy na świecie bez nitów",[1929,"focus"]],
    ["Ucho na gwiazdy",[1992,"zachwyt-spokojny"]],
    ["Dwóch Polaków w kosmosie",[2025,"usmiech-dumny"]],
    ["Szmaragd w miejscu kopalni",[1925,"thinking"]],
    ["Miasto z rybackiej wioski",[1926,"proud"]],
    ["Węgiel jedzie nad morze",[1933,"focus"]],
    ["Stalowa wola narodu",[1937,"focus"]],
    ["Luxtorpedą do Zakopanego",[1936,"curious"]],
    ["Na szczyt w 227 dni",[1936,"focus"]],
    ["Wyższy niż w Rio",[2010,"curious"]],
    ["Powódź tysiąclecia",[1997,"wspolczucie"]],
    ["Zbiornik, który czekał na falę",[2024,"spokoj"]],
    ["Największy pożar lasu",[1992,"wspolczucie"]],
    ["Noc, w której położył się las",[2017,"wspolczucie"]],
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
    ["Kamień z kosmosu",[2018,"eureka"]],
    ["Fortepian i patyki",[1927,"curious"]],
    ["Wieś z kłopotliwą nazwą",[1382,"thinking"]],
    ["Gęsi w butach ze smoły",[1914,"curious"]],
    ["Dwanaście lat ciszy",[2012,"zaduma"]],
    ["Przystanek zabrał nazwę",[2024,"ciekawy-ukos"]],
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
    ["Królowa wiatru",["Dziś","Na Śnieżce silny wiatr wieje","wiatr"]],
    ["Zegar z jednym palcem",["XV w.","Pochodzi z XV wieku","thinking"]],
    ["Klasztor na skale",["XI w.","Benedyktyni przyszli tu w XI w.","curious"]],
    ["Zjedź na dół",["Dziś","Wiele kopalń można dziś zwiedzić","curious"]],
    ["Dziura, z której świeci żarówka",["Dziś","Kopalnia w Bełchatowie to jeden z największych dołów","focus"]]
  ]);
  /* Akcesoria to oszczędne symbole tematu, nie odtworzone stroje konkretnych postaci.
     Kula, oczy i licznik zachowują geometrię 01A. Nie dodajemy oznak jednostek wojskowych ani broni.
     Wysokie nakrycia mają zapas nad głową; rozmiar liczników i źrenic pozostaje ten sam. */
  // Wspólna bryła kasku: wypukła skorupa z grzbietem, osobny daszek i cień pod rondem.
  // Warianty symbolizują zawód/temat, a nie rzeczywisty model historycznego wyposażenia.
  function kask(rodzaj) {
    const bialy = rodzaj === "inzynier", lampa = rodzaj === "gornik";
    const jasny = bialy ? "#FFFDF3" : lampa ? "#F0C77B" : "#FFDE82";
    const sredni = bialy ? "#D5D8D2" : lampa ? "#C5873F" : "#F2B62E";
    const ciemny = bialy ? "#929C99" : lampa ? "#94612E" : "#C17C18";
    const grzbiet = bialy ? "#FFFFFF" : lampa ? "#F5D79B" : "#FFE8A2";
    return { nad: 23, svg: `<g class="kask-bryla" stroke-linejoin="round" stroke-linecap="round">
      <defs><linearGradient id="kaskSkorupa" x1="0" y1="0" x2=".95" y2=".85"><stop stop-color="${jasny}"/><stop offset=".58" stop-color="${sredni}"/><stop offset="1" stop-color="${ciemny}"/></linearGradient><linearGradient id="kaskDaszek" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${jasny}"/><stop offset="1" stop-color="${sredni}"/></linearGradient></defs>
      <path d="M47 20 Q86 18 123 15 L122 24 Q91 31 48 27Z" fill="#2B1D0E" opacity=".16"/>
      <path d="M43 17 C43 -2 57 -13 76 -16 Q81 -21 92 -17 C111 -14 123 -2 124 17 L120 21 Q87 28 44 22Z" fill="url(#kaskSkorupa)" stroke="#2B1D0E" stroke-width="2.4"/>
      <path d="M96 -14 C112 -9 122 3 124 17 L120 21 L104 23 C108 10 104 -5 96 -14Z" fill="${ciemny}" opacity=".57"/>
      <path d="M70 16 C70 4 72 -8 78 -15 Q83 -20 91 -16 C87 -6 86 5 88 16Z" fill="${grzbiet}" stroke="${ciemny}" stroke-width="1.25"/>
      <path d="M50 10 C52 -1 61 -8 68 -9" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity=".65"/>
      <path d="M45 17 Q79 23 119 16 L126 17 Q135 20 130 25 Q116 32 78 28 L47 25 Q36 24 37 21 Q38 18 45 17Z" fill="${ciemny}" stroke="#2B1D0E" stroke-width="2.2"/>
      <path d="M45 16 Q80 22 119 15 L127 16 Q134 19 128 22 Q108 28 78 25 L44 22 Q35 21 41 18Z" fill="url(#kaskDaszek)" stroke="#2B1D0E" stroke-width="1.8"/>
      <path d="M50 21 Q80 25 103 23" fill="none" stroke="${grzbiet}" stroke-width="1.7" opacity=".9"/>
      ${lampa ? '<rect x="77" y="-2" width="17" height="20" rx="4" fill="#555C54" stroke="#2B1D0E" stroke-width="1.7"/><circle cx="87.5" cy="8" r="10.8" fill="#495B61" stroke="#2B1D0E" stroke-width="2"/><circle cx="87.5" cy="8" r="7.5" fill="#D9E5E5" stroke="#86999E" stroke-width="1"/><circle cx="85" cy="5.5" r="2.5" fill="#FFF9D6"/><path d="M90 10l2 2" stroke="#FFFFFF" stroke-width="1.3"/>' : ''}
    </g>` };
  }
  const AKCESORIA = {
  "mitra": {
    "nad": 30,
    "svg": "<g transform=\"translate(0 -4)\"><g stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linejoin=\"round\"><path d=\"M56 22 Q54 12 61 2 L81 -19 Q82 -21 85 -18 L105 3 Q111 12 108 22 Q82 32 56 22Z\" fill=\"#FFF6DF\"/><path d=\"M83 -18 L105 3 Q111 12 108 22 Q101 26 94 27 L94 5Z\" fill=\"#D9C79C\" stroke=\"none\"/><path d=\"M56 22 Q82 30 108 22 L109 28 Q82 36 55 27Z\" fill=\"#D7A84E\"/><path d=\"M81 -16 L81 22 M70 9 L92 9\" stroke=\"#BC8D39\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M62 7 L76 -9\" stroke=\"#fff\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></g></g>"
  },
  "piuska": {
    "nad": 9,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\"><path d=\"M58 14 Q63 -2 82 -3 Q103 -3 108 14 Q82 23 58 14Z\" fill=\"#FFFDF6\"/><path d=\"M84 -2 Q102 1 108 14 Q98 19 96 17 Q96 4 84 -2\" fill=\"#E0DACB\" stroke=\"none\"/><path d=\"M82 -3 Q73 4 72 17 M82 -3 Q91 4 93 17\" stroke=\"#D2C9B6\" stroke-width=\"1.4\" fill=\"none\"/><path d=\"M80 -3 Q82 -6 84 -3\" fill=\"none\" stroke-linecap=\"round\"/></g>"
  },
  "wojskowa": {
    "nad": 21,
    "svg": "<g transform=\"translate(0 -13)\"><g stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linejoin=\"round\"><path d=\"M47 22 L48 10 Q79 -8 113 8 L119 18 L111 26 Q82 32 47 22Z\" fill=\"#788263\"/><path d=\"M91 0 Q103 3 113 8 L119 18 L111 26 Q98 30 90 30Z\" fill=\"#5A674E\" stroke=\"none\"/><path d=\"M48 22 Q82 29 113 24 L116 31 Q88 37 47 28Z\" fill=\"#59634F\"/><path d=\"M47 28 Q75 35 116 31 Q121 36 110 38 Q80 39 47 28Z\" fill=\"#3E4938\"/><path d=\"M54 12 Q69 5 85 5\" fill=\"none\" stroke=\"#B4BC96\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></g></g>"
  },
  "cylinder": {
    "nad": 28,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.35\" stroke-linejoin=\"round\"><path d=\"M55 16 L53 -15 Q81 -27 111 -18 L109 16Z\" fill=\"#4B4944\"/><path d=\"M96 -22 Q106 -22 111 -18 L109 14 L96 14Z\" fill=\"#343832\" stroke=\"none\"/><ellipse cx=\"82\" cy=\"-16\" rx=\"29\" ry=\"7\" fill=\"#62645B\"/><path d=\"M55 9 Q82 14 109 9 L109 18 Q80 25 55 18Z\" fill=\"#806754\"/><path d=\"M45 17 Q81 10 119 17 Q124 23 112 27 Q78 32 44 24 Q39 21 45 17Z\" fill=\"#3D4139\"/><path d=\"M55 21 Q80 25 107 21\" fill=\"none\" stroke=\"#777A69\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></g>"
  },
  "kask": kask("budowa"),
  "kask-bialy": kask("inzynier"),
  "kask-gorniczy": kask("gornik"),
  "widly": {
    "nad": 0,
    "svg": "<g transform=\"rotate(10 141 49)\" stroke=\"#2B1D0E\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M138 85 L139 37 Q141 32 145 37 L143 85Z\" fill=\"#B0875D\"/><path d=\"M141 38 Q127 34 128 25 L128 17 Q128 14 131 15 L131 26 Q132 32 140 32 L140 12 Q140 9 143 11 L143 32 Q151 31 152 25 L152 15 Q154 12 155 15 L155 25 Q155 34 145 38Z\" fill=\"#849792\"/><path d=\"M130 17 V25 M142 12 V26 M154 17 V24\" stroke=\"#C9D0C2\" fill=\"none\" stroke-width=\".8\"/></g>"
  },
  "biret": {
    "nad": 19,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.25\" stroke-linejoin=\"round\"><path d=\"M57 12 L57 21 Q81 30 107 21 L107 12Z\" fill=\"#384348\"/><path d=\"M42 8 L80 -15 L124 5 L84 26Z\" fill=\"#485F66\"/><path d=\"M80 -15 L124 5 L84 26 L88 17Z\" fill=\"#34474D\" stroke=\"none\"/><path d=\"M42 8 L84 26 L124 5\" stroke=\"#2B1D0E\" stroke-width=\"2.25\" fill=\"none\"/><path d=\"M83 3 L116 14 L116 29\" stroke=\"#CEA64D\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"83\" cy=\"3\" r=\"2.3\" fill=\"#CEA64D\" stroke-width=\"1.5\"/><path d=\"M113 28 L119 28 L121 37 Q117 40 112 37Z\" fill=\"#CEA64D\" stroke-width=\"1.5\"/></g>"
  },
  "binokle": {
    "nad": 0,
    "svg": "<g stroke=\"#795D37\" stroke-width=\"1.65\" fill=\"none\" stroke-linecap=\"round\"><ellipse cx=\"66.5\" cy=\"46\" rx=\"12.2\" ry=\"15.3\"/><ellipse cx=\"95\" cy=\"42.7\" rx=\"12.2\" ry=\"15.3\"/><path d=\"M78 42 Q81 37 84 41\"/><path d=\"M106 47 Q121 62 109 77\" stroke-dasharray=\"2 2\"/><path d=\"M58 38 L60 35 M87 34 L89 31\" stroke=\"#D4AE65\" stroke-width=\"1.4\"/></g>"
  },
  "kapelusz": {
    "nad": 17,
    "svg": "<g transform=\"translate(0 -9)\"><g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\"><path d=\"M55 17 L59 2 Q80 -8 103 1 L109 18Z\" fill=\"#D6B87D\"/><path d=\"M95 -2 L103 1 L109 18 L96 19Z\" fill=\"#B79051\" stroke=\"none\"/><path d=\"M56 11 Q81 18 105 10 L109 18 Q81 25 55 17Z\" fill=\"#9E7848\"/><path d=\"M42 17 Q81 10 121 18 Q127 24 115 30 Q80 39 43 30 Q35 24 42 17Z\" fill=\"#DABC80\"/><path d=\"M44 23 Q81 17 117 23 M48 28 Q80 34 113 28\" fill=\"none\" stroke=\"#AD864F\" stroke-width=\"1.35\" stroke-linecap=\"round\"/><path d=\"M65 3 Q79 0 91 2\" fill=\"none\" stroke=\"#F6E2AE\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></g></g>"
  },
  "kolejarz": {
    "nad": 20,
    "svg": "<g transform=\"translate(0 -10)\"><g stroke=\"#2B1D0E\" stroke-width=\"2.2\" stroke-linejoin=\"round\"><path d=\"M48 21 L47 9 Q80 -9 114 6 L117 21 Q82 30 48 21Z\" fill=\"#385B6B\"/><path d=\"M96 0 Q109 2 114 6 L117 21 L103 25Z\" fill=\"#294653\" stroke=\"none\"/><path d=\"M48 20 Q81 27 117 20 L117 28 Q82 35 48 28Z\" fill=\"#2B3D46\"/><path d=\"M68 26 Q94 26 117 28 Q124 32 115 36 Q88 38 68 26Z\" fill=\"#314952\"/><path d=\"M76 11 H89\" stroke=\"#CFA758\" stroke-width=\"2.3\" stroke-linecap=\"round\"/><path d=\"M53 11 Q66 4 79 4\" stroke=\"#8CB4BF\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"/></g></g>"
  }
};
  Object.assign(AKCESORIA, {
  "helm": {
    "nad": 25,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M50 21 Q50 -8 82 -22 Q113 -8 114 21 Q82 31 50 21Z\" fill=\"#AAB4BB\"/><path d=\"M82 -22 Q113 -8 114 21 Q104 25 95 26 Q97 -2 82 -22Z\" fill=\"#7E8A93\" stroke=\"none\"/><path d=\"M48 18 Q82 29 116 18 L116 26 Q82 37 48 26Z\" fill=\"#8A6B3E\"/><path d=\"M78 26 L86 26 L85 45 Q82 48 79 45Z\" fill=\"#9BA6AE\"/><path d=\"M82 -21 L82 24\" stroke=\"#5E6A73\" stroke-width=\"1.8\" fill=\"none\"/><path d=\"M60 8 Q65 -5 74 -11\" fill=\"none\" stroke=\"#EDF1F3\" stroke-width=\"2\"/><g fill=\"#D8B878\" stroke=\"none\"><circle cx=\"58\" cy=\"25\" r=\"1.8\"/><circle cx=\"70\" cy=\"28\" r=\"1.8\"/><circle cx=\"94\" cy=\"28\" r=\"1.8\"/><circle cx=\"106\" cy=\"25\" r=\"1.8\"/></g></g>"
  },
  "husarz": {
    "nad": 36,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M39 40 Q17 6 41 -31\" fill=\"none\" stroke=\"#8A5A2B\" stroke-width=\"4\"/><path d=\"M40 -28 q-8 -4 -13 -1 q3 6 12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M33 -17 q-8 -4 -13 -1 q3 6 12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M28 -5 q-8 -4 -13 -1 q3 6 12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M28 7 q-8 -4 -13 -1 q3 6 12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M31 19 q-8 -4 -13 -1 q3 6 12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M125 40 Q147 6 123 -31\" fill=\"none\" stroke=\"#8A5A2B\" stroke-width=\"4\"/><path d=\"M124 -28 q8 -4 13 -1 q-3 6 -12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M131 -17 q8 -4 13 -1 q-3 6 -12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M136 -5 q8 -4 13 -1 q-3 6 -12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M136 7 q8 -4 13 -1 q-3 6 -12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M133 19 q8 -4 13 -1 q-3 6 -12 7Z\" fill=\"#fff\" stroke-width=\"1.3\"/><path d=\"M51 20 Q52 -14 82 -17 Q112 -14 113 20 Q82 30 51 20Z\" fill=\"#B7C0C6\"/><path d=\"M82 -17 Q112 -14 113 20 Q104 24 95 25 Q98 0 82 -17Z\" fill=\"#87929A\" stroke=\"none\"/><path d=\"M78 -16 Q82 -26 90 -17 L86 21 L79 21Z\" fill=\"#C99A3E\"/><path d=\"M43 21 Q82 36 121 21 Q114 33 82 34 Q50 33 43 21Z\" fill=\"#9AA5AC\"/><path d=\"M61 6 Q65 -5 72 -9\" fill=\"none\" stroke=\"#F3F6F7\" stroke-width=\"2\"/></g>"
  },
  "korona": {
    "nad": 22,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M52 14 L47 -10 L65 0 L81 -19 L98 0 L117 -10 L111 14 Q83 26 52 14Z\" fill=\"#E8B54B\"/><path d=\"M81 -19 L98 0 L117 -10 L111 14 L94 18Z\" fill=\"#B98429\" stroke=\"none\"/><path d=\"M52 11 Q82 18 111 11 L110 19 Q82 28 53 19Z\" fill=\"#F4D084\"/><circle cx=\"81\" cy=\"5\" r=\"4\" fill=\"#C64F42\"/><circle cx=\"62\" cy=\"8\" r=\"2.5\" fill=\"#477A86\"/><circle cx=\"101\" cy=\"7\" r=\"2.5\" fill=\"#477A86\"/></g>"
  },
  "lotnik": {
    "nad": 18,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M44 21 Q44 -8 75 -12 Q111 -17 121 18 L117 39 L109 39 L106 20 Q81 11 56 24 L55 40 L44 38Z\" fill=\"#936441\"/><path d=\"M91 -11 Q111 -7 121 18 L117 39 L109 39 L106 20Z\" fill=\"#67462E\"/><path d=\"M49 10 Q82 18 117 8\" fill=\"none\" stroke=\"#57361E\" stroke-width=\"5\"/><g fill=\"#ACC9D3\"><ellipse cx=\"67\" cy=\"10\" rx=\"13\" ry=\"9\"/><ellipse cx=\"95\" cy=\"6\" rx=\"13\" ry=\"9\"/></g><path d=\"M78 8 L83 7 M61 6 L67 3 M89 3 L95 0\" fill=\"none\" stroke=\"#F6FAF7\" stroke-width=\"1.8\"/></g>"
  },
  "astronauta": {
    "nad": 16,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M35 52 Q30 8 62 -8 Q99 -20 121 5 Q136 21 135 54 L126 70 L39 70Z\" fill=\"#AFC6C8\" stroke=\"#435C62\" opacity=\".25\"/><path d=\"M40 43 Q38 7 66 -4 Q104 -11 122 22\" fill=\"none\" stroke=\"#FFF\" stroke-width=\"3\"/><path d=\"M33 59 H47 V72 H33Z M119 57 H136 V72 H119Z\" fill=\"#D9D9CF\"/><path d=\"M40 65 Q83 75 126 65 L129 77 Q83 85 37 77Z\" fill=\"#F3E9D1\"/><path d=\"M47 70 H117\" stroke=\"#C64440\" stroke-width=\"3\"/></g>"
  },
  "marynarz": {
    "nad": 17,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M43 14 Q39 3 55 -9 Q75 -20 99 -12 Q122 -8 121 13 Q83 25 43 14Z\" fill=\"#FFF6E2\"/><path d=\"M93 -12 Q117 -7 121 13 Q110 20 99 19Z\" fill=\"#D5D7CE\" stroke=\"none\"/><path d=\"M44 12 Q81 21 121 12 L120 21 Q81 29 45 21Z\" fill=\"#315B6C\"/><path d=\"M48 22 Q83 27 119 21 L104 29 Q74 32 48 22Z\" fill=\"#264653\"/><circle cx=\"81\" cy=\"4\" r=\"7\" fill=\"#315B6C\"/><path d=\"M81 0 V9 M76 5 Q81 12 86 5 M78 1 H84\" fill=\"none\" stroke=\"#F2D185\" stroke-width=\"1.5\"/></g>"
  },
  "strazak": {
    "nad": 20,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M41 20 C41 -6 61 -15 82 -16 C105 -18 123 -2 123 20 L118 27 Q82 31 43 25Z\" fill=\"#C74737\"/><path d=\"M93 -15 Q121 -5 123 20 L118 27 L105 27 Q107 5 93 -15Z\" fill=\"#943629\" stroke=\"none\"/><path d=\"M41 18 Q80 25 122 17 L131 23 Q125 32 82 32 Q36 30 36 25Z\" fill=\"#8C3026\"/><path d=\"M47 16 Q80 23 119 16\" stroke=\"#F8D072\" stroke-width=\"4\"/><path d=\"M70 -2 Q82 -10 94 -4 L92 10 Q82 16 72 10Z\" fill=\"#F1C95B\"/><path d=\"M78 7 L82 1 L86 7\" fill=\"none\" stroke=\"#805D2D\" stroke-width=\"1.6\"/></g>"
  },
  "rowerzysta": {
    "nad": 18,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M41 20 Q44 -4 67 -13 Q97 -22 120 0 L125 15 L117 23 Q81 30 41 20Z\" fill=\"#438F91\"/><path d=\"M92 -12 Q112 -12 120 0 L125 15 L117 23 L102 25Z\" fill=\"#286E78\" stroke=\"none\"/><path d=\"M54 7 L62 1 M69 -4 L79 -7 M88 -7 L97 -3 M105 2 L112 9\" stroke=\"#203C45\" stroke-width=\"5\"/><path d=\"M42 20 Q81 27 117 23 L111 28 Q80 34 47 26Z\" fill=\"#244B55\"/><path d=\"M48 29 L53 64 M115 28 L112 65\" fill=\"none\" stroke=\"#455B58\" stroke-width=\"2.5\"/></g>"
  },
  "muzyk": {
    "nad": 0,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g stroke=\"#74502C\"><path d=\"M122 9 L122 39 Q116 34 110 39 Q107 45 114 47 Q121 48 125 43 L125 19 L143 15 L143 33 Q137 29 132 34 Q129 40 135 42 Q143 43 146 37 L146 4Z\" fill=\"#E6B653\"/><path d=\"M126 15 L142 11\" stroke=\"#F9D886\" stroke-width=\"2\"/></g></g>"
  },
  "astronom": {
    "nad": 0,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"rotate(-36 140 41)\"><path d=\"M126 30 H153 V46 H126Z\" fill=\"#567E8C\"/><path d=\"M151 27 H160 V49 H151Z\" fill=\"#D7AC60\"/><ellipse cx=\"159\" cy=\"38\" rx=\"3.6\" ry=\"11\" fill=\"#B4D3D7\"/><path d=\"M121 34 H126 V42 H121Z M132 46 V61\" fill=\"#A3895E\"/><path d=\"M132 59 L122 76 M132 59 L142 76\" fill=\"none\" stroke=\"#765938\" stroke-width=\"3\"/></g></g>"
  },
  "kucharz": {
    "nad": 36,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M58 14 L54 2 Q40 -4 44 -16 Q49 -28 64 -23 Q72 -35 85 -26 Q100 -31 110 -16 Q123 -14 119 0 Q115 7 108 8 L107 17 Q82 25 58 14Z\" fill=\"#FFF9E9\"/><path d=\"M85 -26 Q100 -31 110 -16 Q123 -14 119 0 Q115 7 108 8 L107 17 L96 20 Q100 -5 85 -26Z\" fill=\"#D9D9CB\" stroke=\"none\"/><path d=\"M58 9 Q82 14 108 9 L107 20 Q82 28 58 20Z\" fill=\"#F0E7D5\"/><path d=\"M62 -10 L65 5 M79 -16 L79 5 M96 -11 L93 5\" stroke=\"#CFC7B5\" stroke-width=\"1.5\"/></g>"
  },
  "kibic": {
    "nad": 5,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M41 14 Q80 0 124 11 L124 19 Q81 8 42 23Z\" fill=\"#FDF7E7\"/><path d=\"M43 18 Q84 8 124 15 L124 21 Q82 13 43 25Z\" fill=\"#CD3737\"/><path d=\"M46 64 Q83 70 116 61 L117 73 Q81 81 45 73Z\" fill=\"#FFF6DF\"/><path d=\"M49 70 Q82 76 115 68 L117 73 Q81 81 45 73Z\" fill=\"#D93F3D\"/></g>"
  },
  "kompas": {
    "nad": 2,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(0 1)\"><circle cx=\"141\" cy=\"45\" r=\"17\" fill=\"#A47A3D\"/><circle cx=\"141\" cy=\"45\" r=\"13.2\" fill=\"#F8F3DE\"/><path d=\"M141 32 V35 M141 55 V58 M128 45 H131 M151 45 H154\" stroke=\"#7D7056\" stroke-width=\"1.1\"/><path d=\"M146 35 L143 47 L136 55 L139 43Z\" fill=\"#C9483C\"/><path d=\"M136 55 L139 43 L143 47Z\" fill=\"#416E79\"/><circle cx=\"141\" cy=\"45\" r=\"2\" fill=\"#A47A3D\"/><path d=\"M139 28 Q141 22 143 28\" fill=\"none\"/></g></g>"
  },
  "wedrowiec": {
    "nad": 15,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M53 15 L55 -3 Q80 -13 104 -3 L111 15Z\" fill=\"#819777\"/><path d=\"M95 -8 L104 -3 L111 15 L98 19Z\" fill=\"#5D765A\" stroke=\"none\"/><path d=\"M53 9 Q80 14 108 8 L112 16 Q81 24 53 17Z\" fill=\"#5A7254\"/><path d=\"M38 17 Q81 9 127 17 L129 22 Q115 31 81 30 Q44 30 36 23Z\" fill=\"#A2AD8B\"/><path d=\"M47 22 Q82 28 116 22\" stroke=\"#677D62\" stroke-width=\"1.5\"/></g>"
  },
  "malarz": {
    "nad": 16,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M48 14 Q43 -4 62 -10 Q93 -20 116 1 Q122 13 110 18 Q80 24 48 14Z\" fill=\"#3C6675\"/><path d=\"M97 -9 Q117 -6 118 9 L110 18 L97 20Z\" fill=\"#2D4D5C\" stroke=\"none\"/><path d=\"M80 -12 L83 -17\" stroke=\"#315361\" stroke-width=\"3\"/><g transform=\"rotate(18 141 49)\"><path d=\"M137 38 H143 V76 H137Z\" fill=\"#A17A4D\"/><path d=\"M137 31 H143 V42 H137Z\" fill=\"#C3C9C4\"/><path d=\"M137 31 Q130 23 140 14 Q148 24 143 31Z\" fill=\"#4B776E\"/><path d=\"M140 14 L143 22\" stroke=\"#EEC45E\" stroke-width=\"2\"/></g></g>"
  },
  "lupa": {
    "nad": 0,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"rotate(-26 138 43)\"><path d=\"M134 54 H142 V76 H134Z\" fill=\"#9A7444\"/><circle cx=\"138\" cy=\"41\" r=\"15\" fill=\"#CAF0ED\" fill-opacity=\".72\"/><circle cx=\"138\" cy=\"41\" r=\"11.5\" fill=\"none\" stroke=\"#88A6A7\" stroke-width=\"1.5\"/><path d=\"M130 38 Q132 33 136 33\" fill=\"none\" stroke=\"white\" stroke-width=\"2\"/></g></g>"
  },
  "naukowiec": {
    "nad": 0,
    "svg": "<g stroke=\"#2B1D0E\" stroke-width=\"2.1\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g stroke=\"#52787D\" stroke-width=\"2\" fill=\"#DBF1EE\" fill-opacity=\".25\"><rect x=\"52.5\" y=\"33.5\" width=\"27.5\" height=\"27\" rx=\"9\"/><rect x=\"82\" y=\"29.5\" width=\"27\" height=\"27\" rx=\"9\"/><path d=\"M80 43 L82 41 M52 42 L42 39 M109 39 L120 33\" fill=\"none\"/></g><path d=\"M58 37 L65 35 M88 33 L95 31\" fill=\"none\" stroke=\"#FFF\" stroke-width=\"1.7\"/></g>"
  }
});
  // id opowieści, tytuł kroku, symbol, dokładny fragment redakcyjnego tekstu.
  const KOSTIUMY = new Map([
    ["skradzione\nKsiążę okradł papieża",["piuska", "w papieskiej kaplicy"]],
    ["slgranice\nPaństwo biskupa",["mitra", "biskup krakowski kupił sobie całe księstwo"]],
    ["panstwa\nKradnij, ale Siewierz omijaj",["mitra", "Biskup krakowski miał własne państwo"]],
    ["biblioteki\nKsiążki jadą do Petersburga",["mitra", "Bracia Załuscy, obaj biskupi"]],
    ["slpowstania\nBitwa o świętą górę",["wojskowa", "bitwa powstań"]],
    ["zwierzaki\nNiedźwiedzica salutuje",["wojskowa", "na defiladzie w Warszawie"]],
    ["hotele\nHotel pianisty i premiera",["cylinder", "Bristol otwarto w Warszawie w 1901 r."]],
    ["plan\nMiasto dla huty",["kask", "budowano wielką hutę stali"]],
    ["kopalnie\nMiedź spod Lubina",["kask-bialy", "geolog Jan Wyżykowski trafił pod Lubinem"]],
    ["kopalnie\nZjedź na dół",["kask-gorniczy", "zjeżdża się prawdziwą górniczą szolą"]],
    ["kopalnie\nDziura, z której świeci żarówka",["kask", "Kopalnia w Bełchatowie to jeden z największych dołów"]],
    ["plan\nOsiedla od A do Z",["kask-bialy", "budowano tu nowe miasto dla górników i hutników"]],
    ["zfabryki\nMiedziane miasta",["kask-bialy", "W 1957 r. geolog Jan Wyżykowski trafił na wielkie złoże miedzi"]],
    ["dubidze\nWiatraki zamiast drzew",["kask", "farma wiatrowa Nowa Brzeźnica"]],
    ["smaki\nCukier z buraka",["widly", "ze zwykłych buraków"]],
    ["rolnictwo\nZiemia decyduje",["widly", "rolnicy postawili na trawę i krowy"]],
    ["dubidze\nDwór, len i książki",["widly", "uprawiali len"]],
    ["mosty\nMost bez nitów",["biret", "profesor Stefan Bryła"]],
    ["dubidze\nProfesor od ziemi",["biret", "katedrę na uniwersytecie"]],
    ["slkino\nGabinet Iluzji",["binokle", "Mieli projektor i osiemnaście krótkich filmów"]],
    ["slzwyczaje\nNajwiększy kapelusz",["kapelusz", "mieszkańcy spletli kapelusz"]],
    ["dworce\nKolejarz z kuferkiem",["kolejarz", "kolejarz z brązu"]],

    ["kobiety\nJadwiga, król Polski", ["korona", "na Wawelu koronowano dziesięcioletnią Jadwigę"]],
    ["lotnictwo\nPoczta z nieba", ["lotnik", "linia poczty lotniczej z Wiednia do Lwowa"]],
    ["lotnictwo\nSzybowce i góry", ["lotnik", "unosi szybowiec bez silnika"]],
    ["kosmos\nDwóch Polaków w kosmosie", ["astronauta", "okrążył Ziemię 126 razy"]],
    ["slfabryki\nStatkiem z Gliwic", ["marynarz", "Z Gliwic można dopłynąć do Bałtyku"]],
    ["zywioly\nNajwiększy pożar lasu", ["strazak", "wozów strażackich"]],
    ["gzm\nJeden rower na czterdzieści gmin", ["rowerzysta", "Metrorower ruszył w lutym 2024 r."]],
    ["sceny\nChopin w uzdrowisku", ["muzyk", "Fryderyk Chopin przyjechał do Dusznik"]],
    ["muzea\nGwiazdy nad Śląskiem", ["astronom", "planetarium w Polsce otwarto"]],
    ["kosmos\nUcho na gwiazdy", ["astronom", "słucha fal radiowych z kosmosu"]],
    ["jedzenie\nPierniki z Torunia", ["kucharz", "O toruńskim pierniku wspomina zapis z 1380 r."]],
    ["pilka\nCztery miasta na EURO", ["kibic", "Polska i Ukraina zorganizowały mistrzostwa Europy"]],
    ["slmapy\nMapa do góry nogami", ["kompas", "Nauczyciel Martin Helwig z Nysy zrobił"]],
    ["slgranice\nMapa do góry nogami", ["kompas", "mapę Śląska narysował w 1561 r. Martin Helwig"]],
    ["gory\nKrólowa wiatru", ["wedrowiec", "Na Śnieżce silny wiatr wieje"]],
    ["reczne\nKwiaty z Włocławka", ["malarz", "Malarki pokrywały talerze wielkimi kwiatami"]],
    ["dubidze\nKamień z kosmosu", ["lupa", "ktoś się zorientował, że to przybysz z kosmosu"]],
    ["muzea\nDotknij i sprawdź", ["naukowiec", "W centrum nauki trzeba"]],
    ["wynalazki\nŚwiatło z ropy", ["naukowiec", "aptekarz Ignacy Łukasiewicz zapalił"]],
  ]);
  // Kolejne ręcznie dobrane daty: klucz opowieści, tytuł, dosłowna kotwica w tekście.
  // Zakres lub stulecie pozostają zakresami, a rok teraźniejszości wyznacza zegar.
  const ROZDZIALY = new Map([
    ["numery\nKamień w połowie drogi",[1151,"Słup w Koninie pochodzi z 1151 r.","curious",""]],
    ["tychy\nPięć groszy za gonty",[1467,"W 1467 r. pisarz z Pszczyny","curious",""]],
    ["tychy\nGroby pod boiskiem",["XIII w.","28 grobów z XIII w.","curious","lupa"]],
    ["tychy\nPiwo na drodze",[1629,"warzył tu piwo już w 1629 r.","curious",""]],
    ["tychy\nDrugi browar i pociąg",[1898,"Warzono je tu od 1898 r.","happy","kolejarz"]],
    ["tychy\nPałac przy browarze",["Dziś","Tuż za browarem stoi pałac myśliwski","curious",""]],
    ["tychy\nJezioro zrobione dla huty",[1703,"huty żelaza, którą założono w 1703 r.","curious",""]],
    ["tychy\nAmazonka z Paprocan",[1802,"urodzony w Paprocanach w 1802 r.","curious",""]],
    ["tychy\nKsiążęta i winda na obiad",[1861,"Zbudowano go w 1861 r.","curious","cylinder"]],
    ["tychy\nChór z jednym fletem",[1910,"W listopadzie 1910 r. w domu Krzyżowskich na Glince powstał chór Harmonia","happy","muzyk"]],
    ["tychy\nNoc w Paprocanach",[1919,"1919 r. w Paprocanach zaczęło się pierwsze powstanie śląskie","fear","",true]],
    ["tychy\nBomba, która się odbiła",[1939,"We wrześniu 1939 r. na torach między Tychami a Kobiorem walczył","fear","",true]],
    ["tychy\nNie nad węglem",[1950,"4 października 1950 r. rząd uchwalił","curious","kask-bialy"]],
    ["tychy\nGoście na budowie",[1954,"W maju 1954 r. przyjechali architekci","happy","kask-bialy"]],
    ["tychy\nHerb jak ściana",[1950,"W 1950 r. miasto dostało nowy herb","curious",""]],
    ["tychy\nAleja z rur",[1954,"Dopiero w lipcu 1954 r. zastąpiła je jedna","curious","kask"]],
    ["tychy\nDorosłe drzewa w prezencie",[1954,"w 1954 r. na dzisiejszy plac Baczyńskiego przewieziono lipy","happy",""]],
    ["tychy\nStary Rynek jest nowy",["Dziś","w dzisiejszej fontannie bawią się trzy wydry z brązu","curious",""]],
    ["tychy\nAnna, czyli pałace",["1951–1955","Osiedle A budowano w latach 1951 do 1955","curious","kask-bialy"]],
    ["tychy\nOsiedle gra w filmach",[2024,"W 2024 r. osiedle A wygrało plebiscyt","happy",""]],
    ["tychy\nTrafisz do domu po słoniu",["Dziś","Tabliczki są tam do dziś","curious",""]],
    ["tychy\nLampa dla olbrzyma",[2009,"obecna w 2009 r.","sad","kask-gorniczy"]],
    ["tychy\nBarbara i chłopcy z gęsią",[1957,"Na skwerze od 1957 r.","happy",""]],
    ["tychy\nDomy schodkami",["Dziś","Na osiedlu L stoją domy ułożone schodkami","curious",""]],
    ["tychy\nTrzy misie i gąska",[2018,"imiona dostały dopiero w 2018 r.","happy",""]],
    ["tychy\nZegar między blokami",[2009,"Zbudował go w 2009 r.","curious","naukowiec"]],
    ["tychy\nMozaika się przeprowadza",[1965,"Na ścianie Teatru Małego od 1965 r.","curious","malarz"]],
    ["tychy\nŻyrafa bez żyrafy",[1975,"Odsłonięto go 5 maja 1975 r.","curious",""]],
    ["tychy\nKrzyż wraca na miejsce",[1979,"23 kwietnia 1979 r. dźwig miał zabrać","happy",""]],
    ["tychy\nOddech kopalni",[1960,"W 1960 r. kopalnia Boże Dary","curious","kask-gorniczy"]],
    ["tychy\nTrzy misy w lesie",["Dziś","Dziś osadnik jest rekultywowany","curious",""]],
    ["tychy\nRzeka zwana Dupiną",["Dziś","Rzeka przy stawach nazywa się dziś Mleczna","curious",""]],
    ["tychy\nPapier znad Mlecznej",[1887,"Fabrykę celulozy w Czułowie uruchomiono w 1887 r.","curious",""]],
    ["tychy\nZ fabryki na Everest",[1980,"17 lutego 1980 r. stanął z Leszkiem Cichym","happy","wedrowiec"]],
    ["tychy\nPort bez morza",[2002,"W 2002 r. prezydent ogłosił je miastem portowym","happy","marynarz"]],
    ["tychy\nSkazany na bluesa",["Dziś","Dziś stoi z brązu przy alei Niepodległości","curious","muzyk"]],
    ["tychy\nMiasto na lodzie",[1969,"Sztuczny lód jest tu od 1969 r.","happy","kibic"]],
    ["tychy\nKot, orkiestra i fortepian",[2022,"od 2022 r. fortepian","happy","muzyk"]],
    ["tychy\nMedale z jeziora",["Dziś","Dziś jest tu nowa przystań kajakowa","happy",""]],
    ["tychy\nNamiot pełen ikon",[1982,"Kościół poświęcono w 1982 r.","curious",""]],
    ["tychy\nMały Asyż",[2000,"Zaczęli dopiero w 2000 r.","curious",""]],
    ["tychy\nPięć hektarów kwiatów",[1987,"Śląska Giełda Kwiatowa działa tu od 1987 r.","happy",""]],
    ["tychy\nPatrzą na południe",["Dziś","Hanna i Kazimierz Wejchertowie stoją dziś w parku","curious",""]],
    ["dzieje\nGłosowanie na Mazurach i Warmii",[1920,"11 lipca 1920 r. mieszkańcy Warmii, Mazur i Powiśla wybierali","curious",""]],
    ["dzieje\nGłosowanie na Górnym Śląsku",[1921,"20 marca 1921 r. do urn poszło","curious",""]],
    ["pojezierza\nZiemia, która się zapadła",[1997,"Od 1997 r. to miejsce jest pod ochroną","happy",""]],
    ["znikaja\nSosna na Sokolicy",[2018,"We wrześniu 2018 r. podmuch śmigłowca ratunkowego odłamał","sad",""]],
    ["znikaja\nWsie pod jeziorem",[1997,"latem 1997 r. zapora zatrzymała wielką powódź","curious",""]],
    ["zkolei\nKrzyż od krzyżowania",[1851,"W 1851 r. przecięły się tu dwie linie","curious",""]],
    ["sceny\nTeatr na wsi",[1977,"Od 1977 r. w Gardzienicach pod Lublinem działa teatr","happy",""]],
    ["muzea\nPrzeszłość – przyszłości",[1801,"Pierwsze polskie muzeum otworzyła w Puławach księżna Izabela Czartoryska w 1801 r.","happy",""]],
    ["swieta\nPiernik z powiedzenia",[1380,"O toruńskich piernikach pisano już w 1380 r.","happy",""]],
    ["kobiety\nStudent Tadeusz",[1911,"W 1911 r. akademia w Monachium nie przyjmowała kobiet","curious",""]],
    ["mosty\nAkrobaci nad Wisłą",[2010,"Kładkę między Kazimierzem a Podgórzem złożono w 2010 r.","happy",""]],
    // seria 21: miny i czapki w następnych rozdziałach
    ["chwila\nKobiety z Platerówki",[1943,"została na zawsze. W 1943 r. w","happy","wojskowa"]],
    ["chwila\nPrezydent w górach",[1946,"w czasie wojny. W 1946 r. dostał","curious",""]],
    ["chwila\nMordownia i Spokojna",[1977,"urzędowego spisu z 1977 r.","happy",""]],
    ["kanaly\nNajstarszy, z 1334 r.",[1334,"lata, od 1331 do 1334 r.,","curious",""]],
    ["kanaly\nBatory kontra Gdańsk",[1577,"W 1577 r. Gdańsk","curious","korona"]],
    ["kanaly\nDroga za dwa tysiące ludzi",[1774,"już w czerwcu 1774 r. Dwa","sad",""]],
    ["kanaly\nPort w środku Gliwic",[1812,"Kłodnicki, otwarty w 1812 r. Barki","curious","marynarz"]],
    ["kanaly\nKanał Gliwicki",[1939,"otwarto 8 grudnia 1939 r., już","curious","marynarz"]],
    ["kanaly\nUcieczka przed cłem",[1823,"W 1823 r. Prusy","curious","cylinder"]],
    ["kanaly\nDwa piętra wody",[1828,"wystarczyła, więc w 1828 r.","happy","marynarz"]],
    ["kanaly\nPod górę na wózku",[1860,"wodne. Ruszyły w 1860 r., a","happy","marynarz"]],
    ["kanaly\nŚluza bez statków",[1942,"i wracano, aż w 1942 r. budowa","sad","kask"]],
    ["domy\nRozkaz cesarza",[1913,"ponad pięćset lat. W 1913 r.","curious",""]],
    ["domy\nMost odsunięty na bok",[1928,"Zaprojektował go w 1928 r. Stefan","happy","kask"]],
    ["slazot\nPuste szuflady",[1922,"W lipcu 1922 r. fabryka","sad",""]],
    ["slazot\nDyrektorzy idą do rządu",[1926,"Mościcki został w 1926 r.","happy","cylinder"]],
    ["znikaja\nKościół, który zjadło morze",[1874,"odprawiono w marcu 1874 r. W 1900","sad",""]],
    ["graniczymy\nLinia od linijki",[1945,"podzielono w 1945 r. prawie","curious",""]],
    ["swieta\nZegarmistrz i 800 figurek",[1850,"budować szopkę około 1850 r. i nie","happy",""]],
    ["swieta\nSzopka na cały ołtarz",[1908,"Zaczęło się w 1908 r. od","happy",""]],
    ["kobiety\nZłoto w czerwonym berecie",[1928,"dla Polski zdobyła w 1928 r.","happy",""]],
    ["kobiety\nPierwsza na K2",[1978,"z Wrocławia. W 1978 r. jako","happy","wedrowiec"]],
    ["kobiety\nSiedem milionów egzemplarzy",[1978,"ukazała się w 1978 r. i stała","happy",""]],
    ["skradzione\nŁup kapitana Benekego",[1473,"Ten ołtarz płynął w 1473 r. do","curious","marynarz"]],
    ["skradzione\nOłtarz na barkach",[1946,"Amerykanów. W maju 1946 r. ołtarz","happy","kolejarz"]],
    ["skradzione\nWawel w Kanadzie",[1961,"dopiero w styczniu 1961 r. Na","happy",""]],
    ["skradzione\nBiblia z plamą",[1959,"Kanadzie. Wróciła w 1959 r.","happy",""]],
    ["skradzione\nSrebro, które przepadło",[1986,"W marcu 1986 r.","sad",""]],
    ["skradzione\nMonet za szafą",[2000,"We wrześniu 2000 r. ktoś","curious","lupa"]],
    ["skradzione\nPomarańcze na aukcji",[2010,"czasie powstania. W 2010 r.","happy","lupa"]],
    ["mosty\nNajpierw przeszły krowy",[1827,"W 1827 r. huta w","happy","kask"]],
    ["mosty\n24 tramwaje naraz",[1910,"Zanim w 1910 r. otwarto","happy","kask"]],
    ["mosty\nMost, który ustępuje",[1898,"płyną jachty, most z 1898 r. obraca","happy","marynarz"]],
    ["mosty\nAkwedukty bez wody",[1945,"i plany przepadły. W 1945 r.","sad","kolejarz"]],
    ["slmapy\nRzeka z tajemniczego jeziora",[1544,"mapę Śląska wydano w 1544 r. w","curious","kompas"]],
    ["drzewa\nLas, który się wygiął",[1934,"je prawdopodobnie w 1934 r. i być","curious",""]],
    ["zanikle\nRadzieckie miasto widmo",[1992,"wyjechali w 1992 r.","sad",""]],
    ["kopce\nOsada, o której powiedziały dzieci",[1933,"W 1933 r. opadła","happy","lupa"]],
    ["unesco\nKopalnia z epoki kamienia",[1922,"zapomniano, aż w 1922 r. odkrył","curious","lupa"]],
    ["unesco\nMiasto idealne",[1580,"W 1580 r. hetman","happy","kapelusz"]],
    ["tramwaje\nWrócił po pół wieku",[1965,"W 1965 r. Olsztyn","sad",""]],
    ["tramwaje\nJeden koń mechaniczny",[1908,"ciągnie koń. Od 1908 r. tramwaj","happy","kolejarz"]],
    ["slawni\nDom w Żelazowej Woli",[1810,"Chopin urodził się w 1810 r. w","happy","muzyk"]],
    ["swiat\nWąchock i jego sołtys",[2003,"dowcipy o sobie: w 2003 r.","happy",""]],
    ["budynki\nRekord świata, który runął",[1991,"Tower. 8 sierpnia 1991 r., w","sad","kask"]],
    ["prad\nElektrownia, której nie dokończono",[1982,"W 1982 r. nad","sad","kask"]],
    ["prad\nJezioro na szczycie góry",[1979,"ruszyła w styczniu 1979 r.","happy","kask"]],
    ["kolej\nCiuchcia w Bieszczadach",[1898,"odcinek ruszył w 1898 r., a","happy","kolejarz"]],
    ["hanysy\nMiasto pożegnań",[1894,"Od 1894 r.","sad",""]],
    ["hanysy\nGranica przez podwórko",[1922,"W 1922 r. Śląsk","sad",""]],
    ["hanysy\nSzmugiel pod ziemią",[1937,"oba państwa. W 1937 r.","curious","kask-gorniczy"]],
    ["hanysy\nTramwaj przez Brynicę",[1928,"tramwaj. 14 lipca 1928 r.","happy","kolejarz"]],
    ["szkody\nKarb: ulica, której nie ma",[2011,"W 2011 r. w","sad",""]],
    ["szkody\nPole, które stało się jeziorem",[1933,"Na mapie z 1933 r. jest tu","curious",""]],
    ["szkody\nŻabie Doły",[1997,"gatunków ptaków i od 1997 r. to","happy",""]],
    ["szkody\nBiedaszyby",[1935,"resztki węgla. W 1935 r. zawalił","sad","kask-gorniczy"]],
    ["szkody\nGóra z kopalni",[2007,"w Europie. Od 2007 r. nazywa","curious","kask-gorniczy"]],
    ["szkody\nKuźnica Warężyńska",[2005,"piasek dla kopalń. W 2005 r.","happy",""]],
    ["ucieczki\nMyśliwcem na Bornholm",[1953,"5 marca 1953 r. pilot","happy","lotnik"]],
    ["ucieczki\nTrzysta mil do nieba",[1985,"W 1985 r. dwaj","happy",""]],
    ["statki\nLwów, który pływał",[1923,"mieszkanki Lwowa. W 1923 r. „Lwów”","happy","marynarz"]],
    ["statki\nHarcerz dookoła świata",[1932,"W lipcu 1932 r. gdyński","happy","marynarz"]],
    ["statki\nNajstarszy niszczyciel świata",[1976,"na świecie. Od 1976 r. jest","happy","marynarz"]],
    ["statki\nSam na Opty",[1967,"nawet mieszkanie. W 1967 r.","happy","marynarz"]],
    ["statki\nPierwsza dama oceanów",[1978,"niej mąż. W kwietniu 1978 r. jako","happy","marynarz"]],
    ["statki\nRok bez lądu",[1979,"wypłynął w czerwcu 1979 r. z Gdyni","happy","marynarz"]],
    ["statki\nDar od wszystkich",[1982,"w morze w lipcu 1982 r. Kilka","happy","marynarz"]],
    ["wynalazki\nTrzech matematyków i Enigma",[1932,"z Poznania. W 1932 r. Marian","happy","naukowiec"]],
    ["pomniki\nTysiąc krasnali",[1982,"od żartu z władzy. W 1982 r. milicja","happy",""]],
    ["pomniki\nWiewiórki z Orzesza",[2026,"mieszkać? W lipcu 2026 r. przed","happy",""]],
    ["pomniki\nPies, który czekał",[1990,"W 1990 r. przy","sad",""]],
    ["pomniki\nKapral niedźwiedź",[2013,"dostał w Żaganiu w 2013 r.","happy","wojskowa"]],
    ["pomniki\nMiś z klapniętym uszkiem",[2009,"na Piotrkowskiej od 2009 r. Za nim","happy",""]],
    ["pomniki\nCzłowiek na linie",[2004,"linie. Zawisł 1 maja 2004 r., w dniu","happy",""]],
    ["imprezy\nWojna o krowę",[1469,"czyja jest. W lipcu 1469 r. oba","curious",""]],
    ["lotnictwo\nNajwiększy balon świata",[1938,"górę. W październiku 1938 r.","sad","lotnik"]],
    ["lotnictwo\nOsiedle na pasie startowym",[1974,"Do 1974 r.","curious","lotnik"]],
    ["hotele\nDiabeł, król i kolacja",[1364,"W 1364 r. do","happy","korona"]],
    ["hotele\nGwiazdki na talerzu",[2013,"Atelier Amaro w 2013 r. W","happy","kucharz"]],
    ["jezyki\nŁemkowie wracają w Beskid",[1947,"W 1947 r. Łemków","sad",""]],
    ["dworce\nZamek dla pociągów",[1857,"Wrocławski dworzec z 1857 r. udaje","happy","kolejarz"]],
    ["dworce\nBliźniak we Francji",[1900,"w październiku 1900 r. Jego","curious","kolejarz"]],
    ["dworce\nKolejarz z kuferkiem",[1909,"więc przed dworcem z 1909 r. stoi","happy","kolejarz"]],
    ["mlyny\nOsiemnaście kół",[1350,"Wielki Młyn w 1350 r. Kanał","happy",""]],
    ["cmentarze\nKamień z 1699 roku",[1699,"pochodzi z 1699 r. Starsze","curious","lupa"]],
    ["neony\nSiatkarka odbija piłkę",[1961,"Od 1961 r. nad","happy","kibic"]],
    ["neony\nMuzeum, które świeci",[2005,"W 2005 r.","happy",""]],
    ["biblioteki\nKsiążki jadą do Petersburga",[1747,"biskupi, otworzyli w 1747 r.","sad","binokle"]],
    ["biblioteki\nRękopis Kopernika",[1364,"zbiera książki od 1364 r. W","curious","astronom"]],
    ["zapory\nKamienny olbrzym",[1897,"W 1897 r. wielka","curious","kask"]],
    ["zapory\nŚląskie morze",[1956,"W 1956 r.","happy","marynarz"]],
    ["ciuchcie\nPo drewno w Bieszczady",[1898,"ruszył w styczniu 1898 r. Drewna","happy","kolejarz"]],
    ["ciuchcie\nBuraki i Wenecja",[1894,"ze Żnina ruszyła w 1894 r. Woziła","happy","kolejarz"]],
    ["ciuchcie\nPociągiem na plażę",[1896,"pojechał 1 lipca 1896 r. Potem","happy","kolejarz"]],
    ["ciuchcie\nNajstarsza ciągle jeździ",[1853,"tory powstały w 1853 r. Woziły","happy","kolejarz"]],
    ["gruzy\nGdańsk: stary z przodu",[1945,"W 1945 r. z","sad",""]],
    ["gruzy\nSzczecin: powrót nad Odrę",[1994,"wracać dopiero w 1994 r. Kilka","happy",""]],
    ["zoo\nTuzinka",[1937,"W 1937 r. w","happy",""]],
    ["zoo\nAligatorzyca z filmu",[1960,"z Florydy i od 1960 r. mieszka","happy",""]],
    ["wieze\nMelodia, która się urywa",[1927,"pisarzem. Od 1927 r. hejnał","happy","strazak"]],
    ["reczne\nSzopka murarza",[1937,"Mariackim. Od 1937 r. co","happy",""]],
    ["slfabryki\nWinda jako atrakcja",[1899,"pieniądze postawił w 1899 r. nowy, z","happy","cylinder"]],
    ["sldawne\nPająk z Nikiszowca",[1866,"W 1866 r. opisano","curious","lupa"]],
    ["slbrak\nŚląski Wersal",[1945,"był podmokły. W 1945 r.","sad",""]],
    ["slbrak\nBrama, która zmieniła adres",[2025,"lata bez pracy. W 2025 r. wróciła","happy",""]],
    ["slschron\nZamek nad Bielskiem",[1897,"zbudowali w 1897 r. od razu","happy","wedrowiec"]],
    ["slradio\nMłotek zamiast dzwonka",[1927,"się 4 grudnia 1927 r. Jego","happy",""]],
    ["warszawa35\nRynek, którego nie było",[1935,"W 1935 r. domy","curious",""]],
    ["warszawa35\nDzielnica pod pałacem",[1952,"ulice i podwórka. W 1952 r. zaczęto","curious","kask-bialy"]],
    ["prawo\nList do Magdeburga",[1356,"to nie wypada, i w 1356 r. powołał","curious","korona"]],
    ["hanza\nSkarb na dnie zatoki",[1969,"Znaleziono go w 1969 r. i","happy","marynarz"]],
    ["zkolei\nKatowice: wieś z dworcem",[1846,"do wsi Katowice w 1846 r. Już w","happy","kolejarz"]],
    ["zfabryki\nŚwidnik, który lata",[1954,"dostało prawa w 1954 r.","happy","lotnik"]],
    ["lod\nMurcki: prawdziwa tafla w lesie",[2018,"mieszkańców i w 2018 r. tafla","happy","kibic"]],
    ["sceny\nNajstarsze sceny",[1801,"scenę do Kalisza w 1801 r.","happy",""]],
    ["legendy\nKoziołki, które uciekły z kuchni",[1551,"się trykać. Od 1551 r.","happy","kucharz"]],
    ["legendy\nDuch, który liczył rzepę",[1561,"na mapie Śląska z 1561 r.: rogaty","curious",""]],
    ["skarby\nKorona z wysypiska",[1985,"W 1985 i 1988 r.","happy","lupa"]],
    ["skarby\nZłoty pociąg",[2016,"pełen złota. W 2016 r. przy","curious","lupa"]],
    ["skarby\nGoście z kosmosu na Lubelszczyźnie",[1978,"10 maja 1978 r. rolnik","curious","astronauta"]],
    ["panstwa\nKraków jako osobny kraj",[1815,"Kraków istniało od 1815 do 1846","curious",""]],
    ["podziemia\nSrebro spod pługa",[1490,"Podobno około 1490 r. chłop","happy","kask-gorniczy"]],
    ["ruiny\nWiadukty bez pociągu",[1931,"zarabiał, i około 1931 r.","sad","kolejarz"]],
    ["kino\nNajniebezpieczniejsze miasto w Polsce",[2008,"Od 2008 r. ojciec","happy","rowerzysta"]],
    ["jedzenie\nOscypek",[2008,"i wędzą w dymie. Od 2008 r. nazwa","happy","kucharz"]],
    ["jedzenie\nDwieście pięćdziesiąt ton w jeden dzień",[1891,"Zwyczaj zaczął się w 1891 r., kiedy","happy","kucharz"]],
    ["jedzenie\nPaprykarz ma korzenie w Afryce",[1967,"z ryżu i ryby. W 1967 r. w","happy","kucharz"]],
    ["wiara\nKościół z Norwegii",[1841,"w norweskim Vang. W 1841 r. chcieli","happy",""]],
    ["wsie\nDomy szorowane do białości",[1846,"jasne jak nowe. W 1846 r. ta wieś","curious",""]],
    ["zwierzeta\nAraby z Podlasia",[1817,"w Janowie działa od 1817 r. Podczas","happy",""]],
    ["kosmos\nTu spadł kawałek kosmosu",[1914,"bryłę znalazł w 1914 r.","curious","naukowiec"]],
    ["kosmos\nKamienie z nieba",[1994,"25 sierpnia 1994 r. na pole","curious","naukowiec"]],
    ["kosmos\nGdzie naprawdę jest noc",[2009,"tutaj tysiące. W 2009 r. w","happy","astronom"]],
    ["zywioly\nMinus czterdzieści",[1929,"w Polsce, był luty 1929 r. W Żywcu","curious",""]],
    ["figurki\nSłupcio, miś z bursztynu",[1887,"Znaleziono go w 1887 r. w","happy",""]],
    ["smaki\nPiwo z jednego miasta",[1993,"nigdzie indziej. W 1993 r. browar","sad",""]],
    ["oszusci\nDziura w suficie",[1962,"W sierpniu 1962 r.","curious","lupa"]],
    ["zwierzaki\nNiedźwiedzica salutuje",[1919,"umiała maszerować. W 1919 r. na","happy","wojskowa"]],
    ["zwierzaki\nKoń marszałka",[1914,"w Czaplach Małych. W 1914 r. dostał","happy","wojskowa"]],
  ]);
  const rozdzial = (st, step) => {
    const r = ROZDZIALY.get(st?.id + "\n" + step?.title), tekst = step?.k?.t;
    return r && typeof tekst === "string" && tekst.includes(r[1]) ? r : undefined;
  };
  window.OPOWIESCI_CZAS_AKCESORIUM = (st, step) => {
    const wpis = KOSTIUMY.get(st?.id + "\n" + step?.title), tekst = step?.k?.t;
    return rozdzial(st, step)?.[3] || (wpis && typeof tekst === "string" && tekst.includes(wpis[1]) ? wpis[0] : undefined);
  };
  const znanyRok = r => Number.isInteger(r) && r >= 1 && r <= 9999 ? String(r) : typeof r === "string" && /^(Dziś|[0-9]{4}|ok\. [0-9]{4}|[IVX]{1,6} w\.|[0-9]{1,4}–[0-9]{1,4}|[0-9]{1,4} \/ dziś)$/.test(r) ? r : "";
  window.OPOWIESCI_CZAS_ROK = znanyRok;
  /* Strażnik to ciekawy, pogodny przewodnik, nie narrator znudzony własną historią.
     Stary katalog min pozostaje dostępny do wykorzystania w innych kontekstach, lecz
     opowieści mają ograniczoną, spójną paletę. Nieznana mina, "focus", "thinking",
     "sleepy", "zmeczony" itp. oznaczają zainteresowanie, nigdy znużenie.
     Szerokie oczy/strach tylko podczas jawnie oznaczonego konfliktu.
     Smutek zachowujemy, gdy autor wyraźnie opisuje stratę lub tragedię. */
  function minaCzasu(d) {
    const m = d?.mina;
    if ((m === "fear" || m === "wow") && d?.konflikt === true) return m;
    if (m === "sad" || m === "wspolczucie") return "sad";
    if (radosne.has(m)) return "happy";
    if (Object.hasOwn(kierunki, m)) return m;
    return "curious";
  }
  // Indywidualna redakcja 31.12.2026: dokładny tekst, null = świadomie bez zegara.
  // Rok filmu (nie fikcyjnej akcji): https://filmowelodzkie.pl/filmy/vabank/
  // https://filmowelodzkie.pl/filmy/seksmisja/ i https://filmowelodzkie.pl/filmy/akademia-pana-kleksa/
  // Bodo 2015–2016: https://filmowelodzkie.pl/filmy/; Piotrków 1997: filmowelodzkie.pl/lokacje/piotrkow-trybunalski/
  // Daty statystyk porodowych odnoszą się do okresu danych, nie daty publikacji mapy.
  const PRZEJRZANE = new Map([
    ["kultowe\nPodwórko Freda i Gruchy",[1999,"Latem 1999 roku na tym podwórku na Dolnym Mokotowie gangster Fred opowiadał Grusze, jak kiedyś zaufał pewnej kobiecie. Tę scenę z „Chłopaki nie płaczą” zna na pamięć pół Polski. Jedni podają adres Limanowskiego 11, drudzy Powsińska 64a. To ten sam zespół domów.","curious"]],
    ["kultowe\nAgencja Czarny Lotos",[null,"Willa Jutrzenka w Konstancinie stoi przy Długiej 59 od 1905 roku i wygląda, jakby zjechała z Zakopanego. Projekt przypisuje się Władysławowi Jabłońskiemu, który potem był prezydentem Warszawy. W „Chłopaki nie płaczą” dostała mniej dostojną rolę: agencji Czarny Lotos.","curious"]],
    ["kultowe\nDzika 102, czyli dziura w mapie",[null,"Taksówkarz Jurek Kiler mieszkał przy Dzikiej 102. Nie szukaj tego domu, bo Dzika kończy się na długo przed setką. Kręcono w bloku przy Dzikiej 19/23. Płatnego mordercę i tak zamknięto gdzie indziej: więzienie z „Kilera” udawała twierdza w Modlinie.","curious"]],
    ["kultowe\nAlternatywy 4",[1981,"Królestwo gospodarza Anioła to blok przy Grzegorzewskiej 3 na Ursynowie. Zdjęcia ruszyły 9 grudnia 1981 roku, cztery dni przed stanem wojennym. Na ścianie wisi dziś tabliczka z filmowym adresem. Prawdziwa ulica Alternatywy powstała na Ursynowie dopiero w 2005 roku.","happy"]],
    ["kultowe\nSanatorium na trzydziestym piętrze",[null,"W „Misiu” minister Złotnicki leczy się w sanatorium klimatycznym, bardzo wysoko i w gęstej mgle. Ekipa Barei weszła po prostu wczesnym rankiem na taras Pałacu Kultury. A bar Apis z miskami przykręconymi do stołu nigdy nie istniał. To była dekoracja.","curious"]],
    ["kultowe\nBilet do Londynu",[null,"Prezes Ochódzki kupował bilet na samolot w wieżowcu Intraco II przy Chałubińskiego 8. Samolot był prawdziwy, tylko nigdzie nie leciał. Sceny z podróży nakręcono w Iljuszynie, który stał sobie na Okęciu.","curious"]],
    ["kultowe\nCzterdziestolatek z Pańskiej",[null,"Inżynier Karwowski budował Trasę Łazienkowską i Dworzec Centralny, a wracał do bloku przy Pańskiej 61. Serial tak wrósł w miasto, że rondo przy dworcu nazywa się dziś Czterdziestolatka. Mało który bohater filmu ma własne rondo w środku stolicy.","curious"]],
    ["kultowe\nDom, który zmieniał adres",[null,"Kamienica z serialu „Dom” stoi w filmie przy Złotej 25. Naprawdę przez pierwsze dwanaście odcinków grała ją Pańska 85, a potem Kowelska 6 na Pradze. Zburzoną Warszawę kręcono w czeskim mieście Most, które akurat wyburzano pod kopalnię węgla.","curious"]],
    ["kultowe\nBlok Adasia Miauczyńskiego",[null,"W „Dniu świra” Adaś Miauczyński nie może zasnąć, wstać ani wytrzymać z sąsiadami. Jego blok stoi przy Kulczyńskiego 7 na Ursynowie, kilkaset metrów od Alternatyw 4. Najsłynniejsze polskie narzekanie i najsłynniejszy gospodarz domu mieszkali więc prawie po sąsiedzku.","curious"]],
    ["kultowe\nJej Ekscelencja mieszka w Łodzi",[1983,"Dom Jej Ekscelencji z „Seksmisji” stoi w łódzkiej Rudzie Pabianickiej. Przed wojną należał do fabrykantów Kindermannów. Ta sama willa udawała potem Szwajcarię w „Vabanku II”. To prywatny dom za wysokim płotem, więc najlepiej oglądać go na filmie.","curious"]],
    ["kultowe\nToaleta Kiepskich",[null,"Najsłynniejsza polska toaleta na korytarzu mieści się dziś w zamku. Do Topacza pod Wrocławiem trafił plan „Świata według Kiepskich”: salon, kuchnia, sypialnia Ferdka i Halinki oraz mieszkanie Paździochów. Adres w serialu, Ćwiartki 3/4, wymyślili scenarzyści.","happy"]],
    ["kwinto\nBrama w Łęczycy",[1981,"Henryk Kwinto wychodzi na wolność. W „Vabanku” brama należy do więzienia w Łęczycy, urządzonego w klasztorze dominikanów. Siedziano tu przez dwieście lat, do 2006 roku. Pod murem czekają szopenfeldziarze, więc Kwinto wskakuje do dorożki.","curious"]],
    ["kwinto\nSkok, który się nie udał",[1981,"Akcja toczy się w Warszawie, ale kręcono głównie w Łodzi. Przy Piramowicza 6 spada z wysoka cyrkowiec Tadeusz, przyjaciel Kwinty. To nie był wypadek i od tej chwili Kwinto ma komu odpłacić.","curious"]],
    ["kwinto\nGrób przyjaciela",[1981,"Kwinto odwiedza grób Tadeusza na Starym Cmentarzu przy Ogrodowej, w części katolickiej. Ten sam cmentarz gra w obu „Vabankach”. Za murem stoi mauzoleum fabrykanta Scheiblera, wielkie jak katedra.","curious"]],
    ["kwinto\nJubiler z Sieradzkiej",[1981,"Zakład jubilerski, od którego napadu zaczyna się film, mieścił się w Piotrkowie, w kamienicy przy Sieradzkiej. Zamiast pierścionków są tam dziś wystawy, bo lokal zajmuje galeria sztuki. Na ścianie wisi tablica szlaku filmowego.","curious"]],
    ["kwinto\nDom Bankowy Kramera",[1981,"Kilka kroków dalej, na rogu placu Kościuszki, stał Dom Bankowy Kramera. W życiu to kamienica zwana Złotym Rogiem. Wnętrza banku nakręcono jednak w Łodzi. Złodzieje wchodzili więc do banku w jednym mieście, a otwierali sejf w drugim.","curious"]],
    ["kwinto\nPlan w pudle z obrazkami",[1981,"Napad obmyślano w fotoplastykonie Duńczyka, wśród widoczków z dalekich krajów. Urządzenie jest prawdziwe, z pracowni Augusta Fuhrmanna, a takich zachowały się na świecie cztery. Można je zobaczyć w łódzkim Muzeum Kinematografii, w pałacu Scheiblera.","curious"]],
    ["kwinto\nPułapka u Natalii",[1981,"Mieszkanie Natalii było przy Narutowicza 91 w Łodzi. To tu czekała pułapka na Kramera, najsprytniejsza część całego planu. Bankier miał okraść sam siebie, a przynajmniej tak miała to widzieć policja.","curious"]],
    ["kwinto\nUcho od śledzia",[1981,"Finał rozegrał się przed sądem na placu Dąbrowskiego w Łodzi. Kwinto pokazuje Kramerowi gest, który znaczy: ucho od śledzia. Film z 1981 roku był debiutem Juliusza Machulskiego, a Kwintę zagrał jego ojciec Jan.","happy"]],
    ["kwinto\nSzwajcaria koło Pabianic",[null,"W drugiej części Kwinto wywozi Kramera do Szwajcarii. Przynajmniej Kramer w to wierzy. Fałszywa Szwajcaria to willa w łódzkiej Rudzie Pabianickiej, ta sama, która wcześniej była domem Jej Ekscelencji w „Seksmisji”.","curious"]],
    ["kwinto\nŁaweczka Kwinty",[null,"Piotrków jako pierwszy w regionie wytyczył szlak filmowy. Kręcono tu około czterdziestu filmów. Na rogu Sieradzkiej i placu Kościuszki stoi ławeczka Kwinty, tuż obok banku, który okradł. Złodziej ma pomnik, bankier nie.","happy"]],
    ["przebranie\nBerlin na trzecim peronie",[1967,"W 1967 roku na dworcu we Wrocławiu zdjęto tablice z nazwą miasta i zawieszono nowe: Berlin Ostbahnhof. Kręcono dwunasty odcinek „Stawki większej niż życie”. Kapitan Kloss wysiadał w stolicy Rzeszy, a pasażerowie mieli kłopot, gdzie właściwie są.","curious"]],
    ["przebranie\nMur na Mierniczej",[2014,"W 2014 roku Steven Spielberg postawił na wrocławskiej ulicy Mierniczej kawałek Muru Berlińskiego. Do „Mostu szpiegów” pasowały stare, nieremontowane kamienice. Lokatorzy dostawali po sto złotych za zdjęcie anteny. Tę ulicę widać też w „Zimnej wojnie” i „Mieście 44”.","curious"]],
    ["przebranie\nStambuł u fabrykanta",[null,"Pałac Karola Scheiblera w Łodzi grał już wszystko. W „Stawce większej niż życie” był nocnym klubem w Stambule, w „Rodzinie Połanieckich” apartamentem w Wenecji, a w „Życiu na gorąco” gabinetem w Tupanace, której nie ma na żadnej mapie. Dziś mieści się tu Muzeum Kinematografii.","curious"]],
    ["przebranie\nAlgieria przy Franciszkańskiej",["2015–2016","Eugeniusz Bodo kręcił „Głos pustyni” w Algierii. Kiedy w 2016 roku powstał serial o Bodzie, nikt nie leciał do Afryki. Hotel pod palmami urządzono w pałacu Biedermanna przy Franciszkańskiej w Łodzi.","curious"]],
    ["przebranie\nGdańsk pod dachem w Zgierzu",[null,"Łaźnia miejska w Zgierzu z lat dwudziestych prawie się nie zmieniła. W „Trójkącie bermudzkim” jej basen udawał Gdańsk, a po ponad dwudziestu latach cały gmach zagrał gdańską szkołę baletową w „Sercu, serduszku”. Do morza jest stąd ponad 250 kilometrów.","curious"]],
    ["przebranie\nParyż i getto w Piotrkowie",[1997,"Wajda w „Panu Tadeuszu” zrobił z Piotrkowa Paryż, a w „Biesach” miasto w głębi Rosji. W 1997 roku na Starowarszawskiej stanęły mury getta do „Jakuba kłamcy”. Grający główną rolę Robin Williams był pewien, że stare domy też zbudowała ekipa.","curious"]],
    ["przebranie\nMadryt nad Pilicą",[null,"Romański kościółek w Inowłodzu stoi samotnie na wzgórzu, więc może być wszędzie. Był krakowską Skałką w „Bolesławie Śmiałym”, twierdzą pod Madrytem w filmie o wojnie w Hiszpanii i wieżą niemieckiego pałacu Schwarzer Forst w „Czterech pancernych”.","curious"]],
    ["przebranie\nŁódzki teatr w Cieszynie",[1974,"Akcja „Ziemi obiecanej” dzieje się w Łodzi, ale loże, w których fabrykanci robią interesy, są w Cieszynie. W maju 1974 roku ekipa Andrzeja Wajdy zajęła tu teatr na kilka dni. Wykręcono fotele, a nawet wymieniono klamki, żeby wszystko pasowało do XIX wieku.","curious"]],
    ["przebranie\nStacja, na której wybuchła wojna",[null,"Franek Dolas wysiada z pociągu po niewłaściwej stronie, oddaje strzał i jest pewien, że to on zaczął wojnę. Początek filmu nakręcono na małej stacji Pilchowice Nielestno w Sudetach. W 1939 roku te tory leżały w Niemczech, więc pomyłka Franka była tu na swoim miejscu.","curious"]],
    ["przebranie\nKamieniec w Chęcinach",[null,"Prawdziwy Kamieniec Podolski leżał w Związku Radzieckim. Do „Pana Wołodyjowskiego” wzniesiono więc jego makietę na Górze Zamkowej, tuż obok ruin w Chęcinach. Była to jedna z największych dekoracji w polskim kinie. Na końcu, zgodnie z powieścią, wyleciała w powietrze.","curious"]],
    ["przebranie\nAkademia pana Kleksa",[1983,"Akademia pana Kleksa z filmu to pałac w Nieborowie, ale tylko z zewnątrz. Klasy i jadalnię zbudowano w łódzkich halach. Szpaka Mateusza Adaś spotkał w sąsiedniej Arkadii, a schodki z pierwszych scen można znaleźć na podwórku przy Piotrkowskiej 26 w Łodzi.","happy"]],
    ["zaglebia\nChoinki przez cały rok",[null,"W gminie Koziegłowy działa około trzystu firm, które robią sztuczne choinki. Zaczęło się w połowie lat osiemdziesiątych, a pierwsze drzewka przypominały szczotki do butelek. Dziś największe mają 26 metrów i stoją nawet w Dubaju. W sezonie na rozmowę umawiają się dopiero w lutym.","curious"]],
    ["zaglebia\nKożuch z Waksmunda",[null,"Waksmund pod Nowym Targiem to wieś kuśnierzy. W katalogach firm są stąd dziesiątki zakładów, które szyją kożuchy, futrzane kapcie i rękawice. Fach jest na Podhalu stary: cech kuśnierzy założono w Nowym Targu w 1624 roku, a kożuchy do dziś kupuje się na tamtejszym jarmarku.","curious"]],
    ["zaglebia\nDobry dzień, stolarze",[null,"Dobrodzień ma niespełna trzy i pół tysiąca mieszkańców i około stu firm meblowych. W 1812 roku były tu 104 warsztaty, więc niewiele się zmieniło. Najstarszy zakład działa w tym samym miejscu od 1893 roku. Tu powstają też kanapy Kler i stoły do bilardu.","curious"]],
    ["zaglebia\nWielkie krzesło",[1995,"W Swarzędzu przed salonem stolarzy stoi krzesło dla olbrzyma. Pierwsze, z 1995 roku, miało 4,6 metra wysokości. Drewno nie lubi deszczu, więc krzesło trzeba co jakiś czas robić od nowa. Po mieście stoją też wielki wieszak, regał i łóżko plażowe.","happy"]],
    ["zaglebia\nStrzał w nogę i fabryka",[null,"Antoni Tabaka nie chciał umierać na froncie pierwszej wojny. Postrzelił się w nogę, wrócił do Swarzędza i założył fabrykę mebli. Zaczynał z piętnastoma ludźmi, a przed drugą wojną miał ich około 270. O nim i o stolarzach opowiada muzeum w dawnej remizie.","curious"]],
    ["zaglebia\nKanapy pod Kępnem",[null,"W czasach PRL Kępno miało dwie fabryki mebli. Po 1990 roku ruszyły małe rodzinne warsztaty, bo tanie płyty wiórowe były pod ręką, w Wieruszowie. Dziś w powiecie działa ponad sześćset firm meblowych. W statystykach zarobki wyglądają skromnie, ale na ulicach spotyka się bentleye.","curious"]],
    ["zaglebia\nKlasztor, meble i buty",[null,"W Kalwarii Zebrzydowskiej pielgrzym mógł pomodlić się i zamówić szafę. Szkołę stolarską otwarto tu w 1897 roku, a targi mebli odbyły się już w 1914. W sąsiednim Stanisławie Dolnym szyje się za to buty. Szewców przybyło, kiedy upadła wielka fabryka w Chełmku.","curious"]],
    ["zaglebia\nKraina krasnali",["1990–1999","W latach dziewięćdziesiątych wokół Nowej Soli krasnale ogrodowe robiło około czterystu zakładów. Moda minęła, ale w 2008 roku miasto otworzyło park, w którym rządzą skrzaty. Najważniejszy jest Soluś. Ma 5,41 metra i w 2009 roku został największym krasnalem świata.","curious"]],
    ["zaglebia\nSkarpetkowo",["XIX w.","Mieszkańcy Aleksandrowa Łódzkiego mówią o swoim mieście Skarpetkowo. Pończochy robiono tu już pod koniec XIX wieku, a w najlepszych latach skarpety dziergało około czterystu zakładów. Zostało kilkanaście. W 2026 roku miasto wypuściło własną parę.","curious"]],
    ["zaglebia\nKolejka pełna kiełbasy",[null,"Karczew już od końca XIX wieku słynął z rzeźników i wędlin. Podczas okupacji był głównym źródłem mięsa dla Warszawy, choć handlować nim nie było wolno. Bydło pędzono nocami, a mięso przemycano do stolicy kolejką wąskotorową. Żartobliwie mówiono o nim Prosiaków.","curious"]],
    ["zaglebia\nKosz wielki jak dom",[2006,"Na placu Niepodległości w Nowym Tomyślu stoi kosz długości 20, szerokości 10 i wysokości 9 metrów. Pierwszy taki upleciono w 2000 roku, obecny w 2006. Trafił do Księgi rekordów Guinnessa. Amerykańską wiklinę sprowadzono w te okolice w XIX wieku i miasto wciąż z niej żyje.","happy"]],
    ["kopyto\nButy na jedno kopyto",[null,"Tyszowiaki to długie buty bez lewego i prawego. Oba szyto na jedno kopyto, więc można było je zamieniać, a nogę owijano słomą. Legenda mówi, że Jagiełło zamówił w Tyszowcach dziesięć tysięcy par przed Grunwaldem. Dziś kamienne buty stoją na rynku.","curious"]],
    ["kopyto\nSitarze z Biłgoraja",["XIX w.","W pierwszej połowie XIX wieku prawie wszyscy rzemieślnicy w Biłgoraju robili sita. Sami je też sprzedawali, ruszając z towarem w świat. Przy Nadstawnej stoi ich drewniana zagroda, a przed centrum kultury kamienny sitarz wciąż siedzi nad robotą.","curious"]],
    ["kopyto\nKłódki po husarii",["XVIII w.","Świątniki Górne robiły zbroje dla husarii i szable. Kiedy pod koniec XVIII wieku nikt ich już nie chciał, rzemieślnicy zajęli się kłódkami i zamkami. W 1888 roku dostali szkołę ślusarską. Dziś jest w niej muzeum, a przed wejściem stoi wielka prasa.","curious"]],
    ["kopyto\nTysiąc kowali",["XIX w.","W drugiej połowie XIX wieku w Sułkowicach pracowało około tysiąca kowali. W 1646 roku spisano tu ledwie dwóch, w 1781 już 58. Trudno sobie wyobrazić, jak brzmiała ta miejscowość o świcie.","curious"]],
    ["kopyto\nMiasto krawców",[1937,"W 1937 roku w powiecie brzezińskim działało 649 zakładów krawieckich. Już w XIX wieku było to największe skupisko domowych krawców w Królestwie Polskim, a ubrania jechały do Rosji. Muzeum w Brzezinach zbiera żelazka i stare maszyny do szycia.","curious"]],
    ["kopyto\nSto dwadzieścia pieców",[null,"Na przełomie XIX i XX wieku w Medyni Głogowskiej garnki toczyło około 120 warsztatów, bo dobra glina leżała tuż pod ziemią. Po wojnie fach podtrzymała Cepelia, potem prawie zniknął. Od 2001 roku działa tu Zagroda Garncarska i każdy może siąść do koła.","curious"]],
    ["kopyto\nPiec w Iłży",["1615–1619","Między 1615 a 1619 rokiem kupcy z Iłży wysłali do Krakowa 312 transportów garnków. Tutejsi garncarze mieli prawo sprzedawać swoje wyroby pod samym Zamkiem Królewskim. W mieście zachował się kamienny piec do wypalania naczyń, dziś między płotem a czyimś praniem.","curious"]],
    ["kopyto\nCzarny marmur, który nie jest",[1661,"Czarny marmur z Dębnika to naprawdę wapień, ale barokowym kościołom to nie przeszkadzało. W 1661 roku tutejsi kamieniarze dostali przywilej króla. W XX wieku czarne płyty pojechały nawet do Pałacu Kultury i gmachu Sejmu. We wsi jest muzeum kamieniarstwa.","curious"]],
    ["kopyto\nZabawki w jednym kolorze",["XIX w.","Między Żywcem a Suchą Beskidzką zabawki struga się z drewna od XIX wieku. Do pierwszej wojny malowano je jednym kolorem, buraczkowym. Do najstarszych należy scyrkowka, sześcienna grzechotka. Ptaszki z ruchomymi skrzydłami robi się w Stryszawie do dziś.","curious"]],
    ["kopyto\nFajki z piwnicy",[1889,"W 1889 roku Czech Wincenty Swoboda zaczął robić w przemyskiej piwnicy fajki. Dwadzieścia lat później miał wytwórnię i około dwudziestu ludzi. Po wojnie fach przejęli bracia Walatowie, jego dawni pracownicy. Dziś fajka ma w mieście pomnik, na którym można usiąść, i muzeum w Wieży Zegarowej.","happy"]],
    ["kopyto\nMała Ameryka ze szczeciny",[null,"Przed wojną Międzyrzec Podlaski nazywano Małą Ameryką. Bogactwo brało się ze świńskiej szczeciny, którą robotnicy czesali żelaznymi grzebieniami przy lampach naftowych. Szczotki i pędzle jechały w świat, przed samą wojną za kilka milionów dolarów rocznie.","curious"]],
    ["porodowki\nNowy człowiek co dwie minuty",[2025,"W 2025 roku w polskich szpitalach odbyło się 231 tysięcy porodów. Wychodzi jeden co dwie minuty z kawałkiem, bez przerwy na obiad i niedzielę. Każda kropka to sala, w której ktoś właśnie zaczyna krzyczeć.","curious"]],
    ["porodowki\nSto oddziałów mniej",["2010–2025","W 2010 roku dzieci przychodziły na świat w 406 szpitalach, a w 2025 już tylko w 306. Porodów też ubyło, z 403 do 231 tysięcy. Czerwone kropki to oddziały, które zgasiły światło i nie mają zastępcy w tym samym mieście.","curious"]],
    ["porodowki\nGasną jedna po drugiej",["2010–2026","Zobacz, jak mapa rzednie. Na początku znikało po kilka oddziałów rocznie, w 2025 roku aż 26. W 159 z 380 powiatów i miast na prawach powiatu nie ma dziś żadnej czynnej porodówki.","curious"]],
    ["porodowki\nPiętnaścioro na dobę",[2025,"Najwięcej dzieci w Polsce rodzi się przy Żelaznej w Warszawie. W 2025 roku było tu 5470 porodów, czyli piętnaście każdej doby. Tutaj w 1992 roku odbył się pierwszy w kraju poród rodzinny. Ojców wpuszczono na salę, a sufit się nie zawalił.","curious"]],
    ["porodowki\nImię po mamie fundatora",[1912,"Szpital przy Żelaznej otwarto w styczniu 1912 roku. Zapłacił za niego głównie bankier Leon Goldstand z żoną Zofią. Imię Zofia nosiła też jego matka, która umarła przy porodzie. Święta Zofia jest zresztą patronką położnych, więc nikt się nie spierał.","happy"]],
    ["porodowki\nRaport położnej",[1943,"Stanisława Leszczyńska z Łodzi trafiła do Auschwitz-Birkenau w 1943 roku. Sprzeciwiła się rozkazom i nie zabiła żadnego noworodka. Przyjęła w obozie około trzech tysięcy porodów. Opisała to w „Raporcie położnej z Oświęcimia”, wydrukowanym w 1965 roku.","sad"]],
    ["porodowki\nPięć krzyków w pół godziny",[1971,"12 maja 1971 roku w gdańskiej klinice zaczęło się o 10.50, a skończyło o 11.19. W tym czasie na świat przyszło pięcioro dzieci jednej mamy. Przeżyła cała piątka. To pierwsze takie rodzeństwo w historii Polski, trzech chłopców i dwie dziewczynki.","happy"]],
    ["porodowki\nOkno, które dzwoni",[2006,"19 marca 2006 roku siostry nazaretanki otworzyły w Krakowie pierwsze współczesne okno życia w Polsce. Otwiera się je z ulicy, w środku jest ciepło, a dzwonek woła siostry. Do wiosny 2021 roku w oknach Caritasu znaleziono ponad 110 dzieci.","curious"]],
    ["porodowki\nCo drugie przez cięcie",["2010–2025","W 2010 roku przez cesarskie cięcie rodziła jedna trzecia kobiet, dziś prawie połowa. Szpitale różnią się od siebie jak dzień i noc. W Wysokiem Mazowieckiem było to 17 porodów na sto, w jednym ze szpitali w Białymstoku 98.","curious"]],
    ["porodowki\nOddział, który urósł i zgasł",[2025,"W Lesku w 2010 roku były 192 porody. Kiedy zamknęły się oddziały w sąsiedztwie, przyjeżdżało tu coraz więcej kobiet i w 2018 roku było ich już 533. W 2025 zostały 74 porody, a w sylwestra porodówka skończyła pracę.","sad"]],
    ["porodowki\nZ Lutowisk trzy powiaty dalej",[2026,"Z żadnej gminy w Polsce nie jest dalej do porodówki niż z Lutowisk. Do Przemyśla to 73 kilometry w linii prostej, a w Bieszczadach drogi rzadko bywają proste. Lepiej wyjechać przy pierwszym skurczu niż przy trzecim.","curious"]],
    ["porodowki\nJeden poród przez cały rok",[2025,"W Bogatyni w 2010 roku było 235 porodów, w 2024 już tylko 108. W 2025 roku urodziło się tu jedno dziecko. Jeśli kiedyś zapyta w szkole, czy ktoś z klasy jest z tego samego szpitala i rocznika, odpowiedź będzie krótka.","curious"]],
    // Redakcja 1.01.2027: 62 sceny; daty danych UKE (18.09.2026), PESEL (2025),
    // RAD-on (12.2026) i BDL (2003/2025) zgodne z konkretnymi mapami.
    // Radio: https://www.polskieradio.pl/399/7980/artykul/2713312
    // Kelly: https://www.gutenberg.org/ebooks/72600; RWE: https://www.polskieradio.pl/8/8879/Artykul/3126521
    // Łazienki: https://www.lazienki-krolewskie.pl/pl/historia
    // UJ: https://konkurs.uj.edu.pl/historia-uniwersytetu; Nawojka to legenda o XV wieku.
    // PIG: https://www.pgi.gov.pl/dokumenty-pig-pib-all/publikacje-2/przeglad-geologiczny/2021-2/2-luty-1/8206-renowacja-i-konserwacja-kamiennej-plyty-z-tropami-dinozaurow-w-rezerwacie-przyrody-gagaty-soltykowskie/file.html
    // Borkowice: https://www.pgi.gov.pl/dinosaurs/borkowice; Bałtów: Dz.Urz. Woj. Święt. 2012 poz.3496.
    // Daty opisu gatunków i zdjęć nie są wiekiem skamieniałości. Dla niepewnej daty przepisu z 1959 r. – bez zegara.
    ["slawojka\nŁazienka jak luksus",[2003,"Rok 2003, Polska puka do Unii Europejskiej. W 870 gminach łazienki nie ma co czwarte mieszkanie albo jeszcze więcej. Na wsi pod Radomiem i Węgrowem ma ją czasem ledwo co trzecie. Reszta idzie przez podwórko, z latarką.","curious"]],
    ["slawojka\nDwadzieścia dwa lata później",[2025,"To samo w 2025 roku. Mapa zrobiła się niebieska, choć na wschodzie różu jeszcze sporo. Gmin, w których co czwarte mieszkanie nie ma łazienki, zostało 192. Liczą się też stare chałupy, do których nikt już nie wraca na noc.","curious"]],
    ["slawojka\nTu wychodek jeszcze służy",[2025,"Najmniej łazienek mają mieszkania w gminie Rybczewice na Lubelszczyźnie, trochę ponad połowa. Zaraz za nią są Wysokie, podlaskie Czyże i Dubienka nad Bugiem. To gminy, z których ludzie wyjeżdżają, a po dziadkach zostają domy z budką za stodołą.","curious"]],
    ["slawojka\nŚląsk śpi spokojnie",[2025,"Rekordzistą są Jejkowice koło Rybnika, gdzie łazienkę ma 99,8 procent mieszkań. W całej okolicy wynik poniżej dziewięćdziesięciu to rzadkość. Górnik po szychcie musiał się wykąpać, więc wanna była ważniejsza od telewizora.","happy"]],
    ["slawojka\nGenerał od wygódek",[null,"Felicjan Sławoj Składkowski z Gąbina był lekarzem, generałem i ostatnim premierem przed wojną. Jako minister kazał postawić ustęp przy każdym gospodarstwie. Wieś kpiła, ale stawiała. Od jego drugiego imienia mówimy do dziś sławojka.","curious"]],
    ["slawojka\nSerduszko w drzwiach",[null,"Sercem, kółkiem albo księżycem wyciętym w desce wpadało światło, a wychodziło to, co powinno. W środku gwóźdź i pocięta gazeta, z której dało się jeszcze doczytać wczorajsze wiadomości. Na końcu krzyżówki zawsze kogoś brakowało.","curious"]],
    ["slawojka\nPiętnaście metrów od studni",[null,"Budka miała swoje przepisy. Rozporządzenie z 1959 roku ustawiało ją 15 metrów od studni, 10 od okien i siedem i pół od drogi. Podłogę należało codziennie myć. Na różowo gminy, w których te liczby przydają się najbardziej.","curious"]],
    ["slawojka\nNajdłuższa droga do toalety",[null,"Krzyżacy lubili mieć to daleko od łóżka. W Kwidzynie wieża z ustępem stoi 55 metrów od zamku, a prowadzi do niej ganek na pięciu wielkich arkadach. Mówi się na nią gdanisko. Takiego nie ma nikt inny w Europie.","curious"]],
    ["slawojka\nZłamane serce kanonika",[1635,"W 1635 roku francuski dyplomata zapisał w Kwidzynie plotkę. Biskup zganił kanonika za kochankę, a ten postawił wieżę nad rzeczką, która po niemiecku nazywała się Liebe, czyli miłość. I codziennie dawał wyraz temu, co o miłości myśli.","curious"]],
    ["slawojka\nDiabełek pokazuje ogonem",[null,"W Malborku nie było tabliczek z kółkiem i trójkątem. Drogę do ustępu wskazywały rzeźbione diabełki, a dokładnie ich ogony. Gość, który wypił za dużo miodu, też trafiał. Nieczystości spadały prosto do fosy.","curious"]],
    ["slawojka\nZe wszystkiego ocalał wychodek",[1454,"W 1454 roku torunianie mieli dość Krzyżaków i rozebrali im zamek. W całości została tylko jedna rzecz, wieża z ustępem na końcu ganku. Dziś to najlepiej zachowana część zamku i jedna z ładniejszych ceglanych ruin w mieście.","curious"]],
    ["slawojka\nWoda dla całej Warszawy",[1886,"Prezydent miasta Sokrates Starynkiewicz uparł się na wodociągi, a właściciele kamienic byli przeciw. Pisał więc artykuły, urządzał spotkania i postawił na swoim. Projekt zrobił Anglik William Lindley. Woda popłynęła 3 lipca 1886 roku.","curious"]],
    ["slawojka\nŁazienka z królem w środku",["XVII w.","Warszawskie Łazienki naprawdę wzięły nazwę od kąpieli. W latach osiemdziesiątych XVII wieku marszałek Lubomirski postawił tu bogato zdobiony pawilon Łaźni. Sto lat później Stanisław August przerobił go na pałac i mieszkał w nim każdego lata. Najładniejszy remont łazienki w kraju.","happy"]],
    ["radio\nTysiąc trzysta częstotliwości",[2026,"W powietrzu jest tłok, tylko go nie widać. Radio nadaje w Polsce z prawie sześciuset miejsc na ponad 1300 częstotliwościach. Największe maszty słychać w kilku województwach, a najmniejsze ledwo w sąsiedniej wsi.","curious"]],
    ["radio\nHalo, halo, fale 480",["1925–1926","Pierwszą próbną audycję nadano 1 lutego 1925 roku ze stacji Polskiego Towarzystwa Radiotechnicznego w Warszawie. Regularny program Polskiego Radia ruszył 18 kwietnia 1926 roku. Rozpoczęła go Janina Sztompkówna słowami powitania, a potem zabrzmiała muzyka Chopina.","curious"]],
    ["radio\nLegenda z książki",[1928,"Hejnał z radia zna każdy. Opowieść o strzale tatarskiej spopularyzował amerykański pisarz Eric P. Kelly w powieści „The Trumpeter of Krakow” z 1928 roku. Według przekazu usłyszał tę historię od krakowianki Anieli Pruszyńskiej. To legenda, nie potwierdzony opis średniowiecznego wydarzenia.","curious"]],
    ["radio\nDobra 21 mieszkania 6",[1956,"Matysiakowie mówią z radia od 15 grudnia 1956 roku. Rodzina jest zmyślona, za to dostała prawie trzy miliony prawdziwych listów. Kto szuka ich domu na Powiślu, trafi na skrzyżowanie. Numeru 21 przy Dobrej po prostu nie ma.","curious"]],
    ["radio\nJeziorany pod Puławami",[1960,"Wieś z radiowej powieści „W Jezioranach” leży gdzieś koło Puław, a słuchacze odwiedzają ją od maja 1960 roku. Na mapie jej nie ma. Prawdziwe Jeziorany to miasteczko na Warmii, prawie 300 kilometrów dalej na północ.","curious"]],
    ["radio\nProgram z paki Żuka",[null,"Studenci mają w Polsce własne rozgłośnie. Najlepsza historia należy do poznańskiej Afery. Gdy w akademikach tępiono robactwo i nie dało się wejść do studia, cały dzień nadawali z dostawczego Żuka zaparkowanego przed budynkiem.","curious"]],
    ["radio\nSiekiera, motyka na flecie",[1982,"12 kwietnia 1982 roku o 21.00 z dachu przy Grójeckiej w Warszawie odezwało się Radio Solidarność. Sygnałem była okupacyjna „Siekiera, motyka” zagrana na zwykłym flecie. Audycja trwała osiem i pół minuty, bo dłużej było zbyt niebezpiecznie.","curious"]],
    ["radio\nNajchętniej zagłuszane",["1952–1994","Radio Wolna Europa mówiło po polsku z Monachium od 3 maja 1952 roku. Władza zagłuszała je z uporem, a ludzie z takim samym uporem kręcili gałką. Pożegnanie rozgłośni odbyło się 30 czerwca 1994 roku w Poznaniu, już bez trzasków.","curious"]],
    ["radio\nKlëka i hity po kaszubsku",[2004,"Radio Kaszëbë ruszyło w grudniu 2004 roku i mówi w dwóch językach. Wiadomości nazywają się tu Klëka, tak jak laska, którą sołtys posyłał od domu do domu z nowinami. Dziś zamiast laski jest dziesięć nadajników.","curious"]],
    ["radio\nDzwonnica z anteną",[2012,"Na Podlasiu nadaje pierwsze w Polsce prawosławne radio. Antenę Orthodoxii trzymała najpierw kopuła cerkwi w Białymstoku, od 2012 roku robi to dzwonnica. Białoruska Racja ma w okolicy nadajnik o mocy 120 kilowatów, żeby słychać ją było za granicą.","curious"]],
    ["radio\nMoc starej żarówki",[2026,"Sto watów miała kiedyś porządna żarówka w kuchni. Tyle samo mocy mają nadajniki w Skomielnej Czarnej i w Zbroszy Dużej, każdy z własnym programem. Takich maleństw jest w kraju około 150. Radio przestaje grać za trzecim zakrętem.","curious"]],
    ["radio\nKto ma najwięcej masztów",[2026,"Najwięcej częstotliwości ma Radio Maryja, aż 145. ZET i RMF FM mają ich po około osiemdziesiąt, za to z reguły dużo mocniejszych. Kółko w kółku to stacje, które dzielą jeden maszt.","curious"]],
    ["radio\nMilion watów z poligonu",[2026,"Najmocniejszy nadajnik w kraju stoi na dawnym poligonie pod Solcem Kujawskim. Ma tysiąc kilowatów i nadaje Jedynkę na falach długich. Słychać ją w całej Polsce i daleko poza nią, byle nie zapomnieć radia z odpowiednią gałką.","curious"]],
    ["imiona\nZofia pierwsza w kolejce",[2025,"Tak nazywano dziewczynki w 2025 roku. Kropka to urząd, w którym zapisywano dzieci, a barwa to zwycięskie imię. W całym kraju wygrała Zofia, 4415 razy. Za nią Zuzanna, Maja i Laura, prawie łeb w łeb.","happy"]],
    ["imiona\nNikodem wziął Polskę",[2025,"Po grecku Nikodem znaczy mniej więcej „zwycięzca dla ludu”. No to wygrał. W 2025 roku dostało to imię 5772 chłopców, Antoni był drugi, Leon trzeci, a Jan czwarty. W piaskownicy lepiej wołać z nazwiskiem.","happy"]],
    ["imiona\nLaura ma cztery województwa",[2025,"Każde województwo ma swoją ulubienicę. Laura wygrała w kujawsko-pomorskim, łódzkim, podlaskim i świętokrzyskim, Maja w Małopolsce i na Śląsku. W lubuskim remis: 98 Zofii i 98 Zuzann. Dogrywki nie będzie.","curious"]],
    ["imiona\nEmilia z Bielska, Rozalia z Iławy",[2025,"Niektóre miasta nie słuchają reszty. W Bielsku-Białej i Gliwicach wygrała Emilia, w Iławie i Pszczynie Rozalia, w Wołominie Michalina, a w Garwolinie Kornelia. Może jedna fajna nauczycielka, może jedna popularna ciocia.","curious"]],
    ["imiona\nW Zakopanem nadal Maria",[2025,"W kraju Maria jest jedenasta. W zakopiańskim urzędzie była w 2025 roku pierwsza, tak jak u babci i prababci. To samo wyszło w Wieluniu. Moda przychodzi i odchodzi, a Marysia siedzi przy stole i kroi oscypek.","happy"]],
    ["imiona\nHelena wróciła do Warszawy",[2025,"W Warszawie najwięcej było Zofii, a tuż za nimi szły Heleny. U chłopców wygrał Jan przed Leonem i Aleksandrem. Gdyby ktoś zasnął w 1930 roku i obudził się dziś przed przedszkolem, poczułby się jak u siebie.","curious"]],
    ["imiona\nImię z poematu",[1823,"Imię Grażyna wymyślił Adam Mickiewicz. W 1823 roku nazwał tak bohaterkę poematu, od litewskiego słowa, które znaczy „piękna”. Po wojnie Grażyn było pełno w każdej klasie. W 2025 roku przybyło ich w całej Polsce siedem.","curious"]],
    ["imiona\nKrystyny jadą na zjazd",[1998,"Od 1998 roku Krystyny zjeżdżają się na wspólne imieniny. Zaczęły w Katowicach, potem co rok wybierały inne miasto. Do Gdyni przyjechało ich około siedmiuset. Nowych prawie nie przybywa, bo w 2025 roku urodziło się tylko 89.","happy"]],
    ["imiona\nZbyszkowie w trybunale",[2025,"Skoro mogą Krystyny, to mogą i Zbyszkowie. W marcu 2025 roku zjechali się w Trybunale Koronnym w Lublinie. W metrykach stoi zwykle Zbigniew, a takich chłopców przybyło w tamtym roku 49. Zbyszków z urzędową pieczątką dwóch.","happy"]],
    ["imiona\nMieszko nadal w grze",[2025,"Mieszko I leży w poznańskiej katedrze, a jego imię ma się świetnie. W 2025 roku dostało je 376 chłopców. Bolesławów przybyło 43, Dobraw 27, a Dąbrówek cztery. Mieszko pilnuje dziś kolejki do zjeżdżalni.","happy"]],
    ["imiona\nJózefów, Janów, Stanisławów",[null,"Dziedzic zakładał wieś i dawał jej imię, często własne albo syna. Dlatego Józefów mamy na mapie 59, Janowów 47, a Stanisławowów 42. Najgęściej jest ich na Mazowszu, w Łódzkiem i na Lubelszczyźnie. Listonosz musi być czujny.","curious"]],
    ["imiona\nHelena, Maria i jeszcze Zosia",[null,"Żony i córki też dostawały swoje wsie. Na mapie jest 31 Helenowów, 23 Marysiny i ponad dziesięć Zofiówek. Zofia i Helena znów są modne, tylko teraz trafiają do metryk, a nie na drogowskazy.","curious"]],
    ["uczelnie\nTrzysta uczelni z okładem",[2026,"W Polsce działają dziś 344 uczelnie: 136 publicznych, 190 prywatnych i 18 kościelnych. W samej Warszawie jest ich 67. Poznań i Wrocław mają po 21, Łódź 18, a Kraków, który zaczął najwcześniej, tylko 16.","curious"]],
    ["uczelnie\nKazimierz zakłada studia",[1364,"12 maja 1364 roku Kazimierz Wielki założył w Krakowie uniwersytet, drugi w tej części Europy po praskim. Wykłady ruszyły trzy lata później. Potem uczelnia przygasła, aż w 1400 roku odnowił ją Władysław Jagiełło. I tak dostała nazwisko po drugim ojcu.","happy"]],
    ["uczelnie\nStudentka w męskim stroju",["XV w.","Według legendy na początku XV wieku dziewczyna przebrała się za chłopaka, żeby móc studiować w Krakowie. Gdy wyszło na jaw, kim jest, miała tłumaczyć się miłością do nauki. Nie znamy pewnego imienia ani daty tego wydarzenia. Dziś Nawojka jest symbolem walki kobiet o dostęp do studiów.","happy"]],
    ["uczelnie\nAteny pod Kielcami",["ok. 1620","Raków jest dziś spokojną wsią. Około 1620 roku miał Akademię z ponad tysiącem uczniów, założoną przez braci polskich i zwaną sarmackimi Atenami. Uczyli się tu razem arianie, katolicy i cudzoziemcy. W 1638 roku zamknął ją wyrok sądu sejmowego.","curious"]],
    ["uczelnie\nHetman stawia uczelnię",[1594,"Jan Zamoyski miał już własne miasto, więc w 1594 roku dołożył sobie uczelnię. Chciał kształcić szlachtę, ale szlachta wolała konie. W latach 1607–1609 stanowiła raptem pięć procent studentów. Resztę ławek zajęli synowie mieszczan.","curious"]],
    ["uczelnie\nAula z cesarzem",[1702,"Uczelnię we Wrocławiu ufundował w 1702 roku cesarz Leopold I, dlatego reprezentacyjna sala nazywa się Aula Leopoldina. W 1811 roku studiowało tu 222 studentów, sto lat później ponad trzy tysiące, w tym równo sto kobiet.","curious"]],
    ["uczelnie\nMnisi, kapucyni, klerycy",[1952,"Najmniejsza miejscowość z uczelnią to Ląd nad Wartą, wieś z ogromnym opactwem cystersów. Klasztor według tradycji ma początek w 1145 roku. Po kasacie mieszkali tu kapucyni, a od 1921 roku gospodarzami są salezjanie. Od 1952 mają tu seminarium.","curious"]],
    ["uczelnie\nPod niebem Dęblina",[1927,"Szkoła Orląt zaczęła w 1925 roku w Grudziądzu, a dwa lata później przeniosła się do Dęblina. Bujanie w obłokach jest tu częścią programu. Przez trzydzieści lat latali tu też studenci z Indii, Iraku i Birmy.","curious"]],
    ["uczelnie\nSala wykładowa z masztami",["1981–1983","Uniwersytet Morski w Gdyni ma salę, która odpływa. Dar Młodzieży zwodowano w 1981 roku, miesiąc przed stanem wojennym. Dwa lata później studenci popłynęli nim do Japonii i zaliczyli po drodze cały semestr razem z egzaminami.","curious"]],
    ["uczelnie\nOsiem tysięcy łóżek",[1965,"Przy krakowskiej AGH stoi osobne miasto z akademików. Ma szesnaście hektarów, ponad osiem tysięcy miejsc do spania, pocztę, korty i kluby. Pierwszy tysiąc studentów wprowadził się 5 października 1965 roku. Ciszy nocnej historycy nie odnotowali.","curious"]],
    ["uczelnie\nKlucze do miasta",[1956,"Pierwsze juwenalia pod tą nazwą urządzono w Krakowie w 1956 roku. Studenci dostali klucze do miasta, przeszli w przebraniach i wybrali miss. Zaraz potem święto przejęły inne miasta, każde z własną nazwą. Klucze jakoś zawsze wracają do ratusza.","happy"]],
    ["uczelnie\nRok czterdziestu czterech szkół",[2001,"W latach dziewięćdziesiątych wolno już było zakładać uczelnie prywatne, a wyż demograficzny właśnie zdawał maturę. Szkoły wyrastały nawet w miastach, które wcześniej studenta widziały na wakacjach. Rekordowy był 2001 rok, z niego są aż 44 uczelnie z rejestru.","curious"]],
    ["uczelnie\nZgaszone dziekanaty",[2026,"Studentów zaczęło ubywać i szkoły gasły jedna po drugiej. W rejestrze jest 171 uczelni, które już nie działają albo właśnie kończą. W Warszawie zniknęło ich 41. Dyplom nadal jest ważny, tylko na zjazd absolwentów nie ma dokąd pojechać.","sad"]],
    ["smok\nKtoś tu był przed nami",[null,"Kości i tropy znajdowano u nas w cegielniach, żwirowniach i na dnie dawnych kopalń. Niektóre zmieniły podręczniki na całym świecie. Zobacz, kto chodził po Polsce, zanim powstały Tatry i Wisła.","curious"]],
    ["smok\nSmok z cegielni",[null,"W gliniance przy cegielni w Lisowicach zbieracz skamieniałości Robert Borzęcki trafił na kości. Należały do drapieżnika długiego na pięć, sześć metrów, z zębami jak noże. Naukowcy nazwali go Smok wawelski, naprawdę tak, z łacińskim opisem i wszystkim.","curious"]],
    ["smok\nRoślinożerca jak słoń",[null,"Smok miał na co polować. Z tej samej gliny wyszła lisowicja, zwierzę wielkości słonia, z dziobem zamiast zębów. Ważyła do dziewięciu ton. Wcześniej sądzono, że w tamtych czasach tak wielkie były tylko dinozaury, a ona nie była dinozaurem. W 2018 r. opisało ją pismo Science.","curious"]],
    ["smok\nJezioro pełne kości",[null,"W Krasiejowie kopano glinę dla cementowni, a wykopano cmentarzysko sprzed 230 milionów lat. Kości leżą tak, jak zostały, a nad nimi stoi pawilon. W wodzie czekał na ofiarę metopozaur, trzymetrowy płaz z głową jak łopata.","curious"]],
    ["smok\nChudy krewny dinozaurów",[null,"Silezaur, czyli jaszczur ze Śląska, miał dwa metry długości i ważył tyle, co średni pies. Opisał go w 2003 r. profesor Jerzy Dzik. Czy to dinozaur? Naukowcy kłócą się do dziś. Większość uważa, że to ich bardzo bliski kuzyn.","curious"]],
    ["smok\nPierwszy spacer po lądzie",[null,"W kamieniołomie w Zachełmiu Grzegorz Niedźwiedzki zauważył w 2002 r. dziwne dołki w skale. To odciski łap sprzed 390 milionów lat, najstarsze ślady czworonogów na świecie. Wyszło na to, że zwierzęta wyszły na ląd o wiele milionów lat wcześniej, niż pisano w książkach.","curious"]],
    ["smok\nŻółw z Poręby",[null,"W Porębie koło Zawiercia zamiast smoka znaleziono żółwia, jednego z najstarszych na świecie. Skorupa miała do osiemdziesięciu centymetrów. Gatunek nosi imię miasta: Proterochersis porebensis. Mało które miasto w Polsce ma własnego żółwia.","curious"]],
    ["smok\nBiżuteria i tropy",[1999,"Gagat to czarny materiał powstały z uwęglonego drewna, ceniony w jubilerstwie. W lesie pod Skarżyskiem wydobywano glinę do 1977 r. Pozostały po kopalni odsłonięcia skał z tropami dinozaurów. Rezerwat powstał w 1997 r., a w 1999 r. geolodzy i leśnicy zabezpieczyli fragment płyty z tropami pod wiatą.","curious"]],
    ["smok\nKilkaset śladów w piaskowcu",[2021,"W lipcu 2021 r. w czynnej kopalni gliny w Borkowicach pod Przysuchą odkryto kilkaset tropów co najmniej siedmiu gatunków. To jeden z najbogatszych takich zbiorów na świecie. Zwierzęta chodziły tędy prawie dwieście milionów lat temu po błocie, które potem stwardniało na kamień.","curious"]],
    ["smok\nNajpierw ślad, potem park",[2004,"W Bałtowie geolog Gerard Gierliński rozpoznał w skałach tropy allozaura i stegozaura. Miejscowe stowarzyszenia postanowiły pokazać, kto je zostawił. W 2004 r. otwarto park z figurami naturalnej wielkości i do małej wsi zaczęło przyjeżdżać po trzysta tysięcy ludzi rocznie. Dziś podobnych parków jest w Polsce kilkanaście.","happy"]],
    ["smok\nGdzie spotkać dinozaura",[null,"Zielone kropki to prawdziwe znaleziska, szare to parki z figurami. W Krasiejowie, Bałtowie i Zachełmiu ślady można zobaczyć na miejscu. Jeśli kiedyś w glinie wypatrzysz coś, co wygląda jak kość, nie wyciągaj jej. Zrób zdjęcie i zadzwoń do geologów.","curious"]],
  ]);
  window.OPOWIESCI_CZAS_KROK = (st, step) => {
    const q = DATY.get(step?.title), tekst = step?.k?.t, k = KONTEKST.get(step?.title);
    if (typeof tekst !== "string") return;
    const a = window.OPOWIESCI_CZAS_AKCESORIUM(st, step), wyglad = a ? { akcesorium: a } : {};
    const manual = step.k?.rokOpowiesci;
    if (znanyRok(manual)) {
      const d = { rok: manual, mina: step.k?.minaOpowiesci, konflikt: step.k?.konfliktOpowiesci === true };
      return { ...d, mina: minaCzasu(d), ...wyglad };
    }
    const reviewed = PRZEJRZANE.get(st?.id + "\n" + step?.title);
    if (reviewed && tekst === reviewed[1]) {
      const d = { mina: reviewed[2], konflikt: false };
      return { ...(reviewed[0] === null ? { bezDaty: true } : { rok: reviewed[0] }), ...d, mina: minaCzasu(d), ...wyglad };
    }
    const r = rozdzial(st, step);
    if (r) {
      const d = { rok: r[0], mina: r[2], konflikt: r[4] === true };
      return { ...d, mina: minaCzasu(d), ...wyglad };
    }
    if (!q && k && tekst.includes(k[1])) return { rok: k[0], mina: minaCzasu({mina:k[2]}), konflikt: false, ...wyglad };
    // Jeżeli redaktor zmienił datę lub usunął ją z opisu, nie pokazuj starej.
    if (!q || !String(q[0]).split("–").every(rok => new RegExp("(^|\\D)" + rok + "(?!\\d)").test(tekst))) return;
    const d = { rok: q[0], mina: q[1], konflikt: q[2] === true };
    return { ...d, mina: minaCzasu(d), ...wyglad };
  };
  window.OPOWIESCI_CZAS = function (map) {
    let box, etykieta, oczy, nakladka, szata, ostatnieAkcesorium = "", ostatniaMina = "", ostatniRok = "", gra = false;
    function utworz() {
      if (!document.getElementById("op-czas-styl")) {
        const s = document.createElement("style"); s.id = "op-czas-styl"; s.textContent = styl; document.head.append(s);
      }
      box = document.createElement("div"); box.className = "op-czas"; box.setAttribute("role", "img"); box.innerHTML = SVG;
      etykieta = box.querySelector(".year"); oczy = box.querySelector(".eyes"); nakladka = box.querySelector(".akcesorium"); szata = box.querySelector("svg"); document.body.append(box);
    }
    function spojrzenie(p) {
      if (!Array.isArray(p) || p.length < 2 || !p.slice(0,2).every(Number.isFinite) || typeof map?.project !== "function") return "curious";
      const pkt = map.project(p), m = map.getContainer?.().getBoundingClientRect?.(), b = box.getBoundingClientRect();
      const dx = pkt.x + (m?.left || 0) - (b.left + b.width / 2), dy = pkt.y + (m?.top || 0) - (b.top + b.height / 3);
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return "curious";
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return "curious";
      if (Math.abs(dx) > 20 && Math.abs(dy) > 20 && Math.min(Math.abs(dx), Math.abs(dy)) >= .55 * Math.max(Math.abs(dx), Math.abs(dy))) return "look-" + (dy < 0 ? "up" : "down") + "-" + (dx < 0 ? "left" : "right");
      return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "look-left" : "look-right") : (dy < 0 ? "look-up" : "look-down");
    }
    function ruch(on) { gra = !!on; if (box) box.dataset.ruch = gra ? "1" : "0"; }
    function pokaz(d) {
      // Niedatowana scena nadal ma przewodnika, ale bez zegara i podpisu.
      // Dawny "Schemat" to stan widoku, nigdy historyczna data.
      const bezDaty = d?.bezDaty === true || d?.rok === "Schemat", rok = bezDaty ? "" : znanyRok(d?.rok);
      if (!rok && !bezDaty) { if (box) box.hidden = true; return; }
      if (!box) utworz();
      box.hidden = false; box.dataset.ruch = gra ? "1" : "0"; box.dataset.spokojnie = d?.spokojnie === true ? "1" : "0";
      const akcesorium = Object.hasOwn(AKCESORIA, d?.akcesorium) ? d.akcesorium : "";
      const zmianaWidoku = box.dataset.bezDaty !== (bezDaty ? "1" : "0");
      box.dataset.bezDaty = bezDaty ? "1" : "0";
      if (akcesorium !== ostatnieAkcesorium || zmianaWidoku) {
        const a = akcesorium ? AKCESORIA[akcesorium] : null, nad = a?.nad || 0;
        // Zmieniamy wyłącznie warstwę stroju. Zapas góry zwiększa obszar SVG, nie skaluje postaci.
        nakladka.innerHTML = a?.svg || "";
        const h = (bezDaty ? 100 : 138) + nad;
        szata.setAttribute("viewBox", "0 " + (-nad) + " 170 " + h);
        szata.setAttribute("height", String(h));
        box.dataset.akcesorium = akcesorium;
        ostatnieAkcesorium = akcesorium;
      }
      const m0 = minaCzasu(d), m = d?.punkt && m0 === "curious" ? spojrzenie(d.punkt) : m0;
      const mina = Object.hasOwn(OCZY, m) ? m : "curious";
      if (mina !== ostatniaMina) {
        oczy.innerHTML = OCZY[mina]; ostatniaMina = mina;
        box.dataset.mina = mina; box.dataset.mrug = /^(curious|happy|look-)/.test(mina) ? "1" : "0";
      }
      // Teraźniejszość ma swój rzeczywisty rok kalendarzowy. Dane i zegar kroków nadal używają słowa „Dziś”.
      const napis = rok === "Dziś" ? String(new Date().getFullYear()) : rok, kluczRoku = bezDaty ? "bez-daty" : rok === "Dziś" ? rok + "|" + napis : rok;
      if (kluczRoku !== ostatniRok) {
        etykieta.textContent = napis; etykieta.setAttribute("font-size", napis.length > 7 ? "17" : napis.length > 4 ? "21" : "26");
        box.setAttribute("aria-label", bezDaty ? "Strażnik opowieści, bez przypisanej daty" : rok === "Dziś" ? "Czas opowieści: dziś, " + napis : "Czas opowieści: " + rok); ostatniRok = kluczRoku;
      }
    }
    function stop() { box?.remove(); box = etykieta = oczy = nakladka = szata = null; gra = false; ostatniRok = ostatniaMina = ostatnieAkcesorium = ""; }
    return { pokaz, ruch, stop };
  };
})();
