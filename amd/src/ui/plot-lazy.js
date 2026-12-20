// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * A graph of one quantity against another on a canvas, used by the characteristic panel, the measurement table and the
 * XY mode of the oscilloscope, and the downloads of such a graph.
 *
 * @module     filter_electrolab/ui/plot-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {formatSI} from './symbols-lazy';
import {download} from './exporter-lazy';

export const COLOURS = ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#56b4e9', '#6a3d9a', '#8c564b', '#555555',
    '#b8860b'];
export const DASHES = [[], [7, 3], [2, 2], [9, 3, 2, 3]];
const DIVS = 8;
const LOG_DECADES = 8;

/**
 * A linear axis with round limits.
 *
 * @param {number[]} values data
 * @returns {{lo: number, hi: number, ticks: number[], map: function(number): number}} map gives 0..1
 */
export function linearAxis(values) {
    let lo = values.length ? Math.min(...values) : 0;
    let hi = values.length ? Math.max(...values) : 1;
    if (hi - lo <= Math.max(Math.abs(hi), Math.abs(lo)) * 1e-9) {
        lo -= Math.abs(lo) / 2 || 0.5;
        hi += Math.abs(hi) / 2 || 0.5;
    }
    const raw = (hi - lo) / DIVS;
    const exp = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = ([1, 2, 2.5, 5].find((m) => raw / exp <= m) || 10) * exp;
    lo = Math.floor(lo / step + 1e-9) * step;
    hi = Math.ceil(hi / step - 1e-9) * step;
    const ticks = [];
    for (let k = 0; k <= Math.round((hi - lo) / step); k++) {
        const v = lo + k * step;
        ticks.push(Math.abs(v) < step / 1e6 ? 0 : v);
    }
    return {lo, hi, ticks, map: (v) => (v - lo) / (hi - lo)};
}

/**
 * A logarithmic axis over whole decades of the positive values.
 *
 * @param {number[]} values data
 * @returns {{lo: number, hi: number, ticks: number[], map: function(number): number}}
 */
export function logAxis(values) {
    const positive = values.filter((v) => v > 0);
    const top = positive.length ? Math.ceil(Math.log10(Math.max(...positive)) - 1e-9) : 0;
    let bottom = positive.length ? Math.floor(Math.log10(Math.min(...positive))) : top - 1;
    bottom = Math.max(top - LOG_DECADES, Math.min(bottom, top - 1));
    const ticks = [];
    for (let e = bottom; e <= top; e++) {
        ticks.push(Math.pow(10, e));
    }
    return {
        lo: ticks[0], hi: ticks[ticks.length - 1], ticks,
        map: (v) => (v > 0 ? (Math.log10(v) - bottom) / (top - bottom) : -1),
    };
}

/**
 * Draw the grid and the labels of both axes.
 *
 * @param {CanvasRenderingContext2D} ctx context
 * @param {object} view {box, ax, ay, xUnit, yUnit, ink}
 */
function drawGrid(ctx, view) {
    const {box, ax, ay, ink} = view;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 1;
    const line = (x1, y1, x2, y2, strong) => {
        ctx.globalAlpha = strong ? 0.55 : 0.18;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
    };
    ctx.textAlign = 'center';
    ax.ticks.forEach((v, k) => {
        const x = box.x + box.w * ax.map(v);
        line(x, box.y, x, box.y + box.h, v === 0);
        if (k % 2 === 0) {
            ctx.fillText(formatSI(v, view.xUnit), x, box.y + box.h + 15);
        }
    });
    ctx.textAlign = 'right';
    ay.ticks.forEach((v) => {
        const y = box.y + box.h * (1 - ay.map(v));
        line(box.x, y, box.x + box.w, y, v === 0);
        ctx.fillText(formatSI(v, view.yUnit), box.x - 6, y + 4);
    });
}

/**
 * Draw one series as a line, or as points joined by a thin line.
 *
 * @param {CanvasRenderingContext2D} ctx context
 * @param {object} view {box, ax, ay}
 * @param {object} series {x, y, colour, dash, markers}
 */
function drawSeries(ctx, view, series) {
    const {box, ax, ay} = view;
    const at = (k) => [box.x + box.w * ax.map(series.x[k]), box.y + box.h * (1 - ay.map(series.y[k]))];
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x - 4, box.y - 4, box.w + 8, box.h + 8);
    ctx.clip();
    ctx.strokeStyle = series.colour;
    ctx.fillStyle = series.colour;
    ctx.lineWidth = series.markers ? 1 : 2;
    ctx.setLineDash(series.dash || []);
    ctx.beginPath();
    let pen = false;
    series.x.forEach((v, k) => {
        const [x, y] = at(k);
        const visible = Number.isFinite(y) && ay.map(series.y[k]) > -0.5;
        if (visible) {
            ctx[pen ? 'lineTo' : 'moveTo'](x, y);
        }
        pen = visible;
    });
    ctx.stroke();
    if (series.markers) {
        series.x.forEach((v, k) => {
            const [x, y] = at(k);
            ctx.beginPath();
            ctx.arc(x, y, 3.5, 0, 2 * Math.PI);
            ctx.fill();
        });
    }
    ctx.restore();
}

/**
 * Draw a graph.
 *
 * @param {HTMLCanvasElement} canvas target
 * @param {object} cfg {series: [{x, y, colour, dash, markers}], xUnit, yUnit, logy, cursors: [x, x], load: {v, r}}
 * @returns {{box: object, ax: object, ay: object}} the mapping, for the cursors
 */
export function drawPlot(canvas, cfg) {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 600;
    const height = canvas.clientHeight || 300;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '11px sans-serif';
    const ink = getComputedStyle(canvas).color || '#212529';
    const box = {x: 70, y: 10, w: width - 70 - 24, h: height - 10 - 28};
    const all = (key) => [].concat(...cfg.series.map((s) => s[key]));
    const ax = linearAxis(all('x'));
    const ay = cfg.logy ? logAxis(all('y')) : linearAxis(all('y'));
    const view = {box, ax, ay, xUnit: cfg.xUnit, yUnit: cfg.yUnit, ink};
    drawGrid(ctx, view);
    cfg.series.forEach((series) => drawSeries(ctx, view, series));
    if (cfg.load && cfg.load.r > 0) {
        const x = [];
        for (let k = 0; k <= 100; k++) {
            x.push(ax.lo + (ax.hi - ax.lo) * k / 100);
        }
        drawSeries(ctx, view, {x, y: x.map((u) => (cfg.load.v - u) / cfg.load.r), colour: ink, dash: [6, 4]});
    }
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    (cfg.cursors || []).forEach((value, i) => {
        if (value === null) {
            return;
        }
        const x = box.x + box.w * ax.map(value);
        ctx.beginPath();
        ctx.moveTo(x, box.y);
        ctx.lineTo(x, box.y + box.h);
        ctx.stroke();
        ctx.fillText(i === 0 ? 'A' : 'B', x, box.y + 10);
    });
    ctx.setLineDash([]);
    return view;
}

/**
 * Download rows of numbers as a CSV file.
 *
 * @param {string[]} header column titles
 * @param {number[][]} rows values
 * @param {string} name file name without extension
 */
export function downloadCsv(header, rows, name) {
    const quote = (text) => '"' + String(text).replace(/"/g, '""') + '"';
    const lines = [header.map(quote).join(',')].concat(rows.map((r) => r.join(',')));
    download(new Blob([lines.join('\r\n') + '\r\n'], {type: 'text/csv'}), name + '.csv');
}

/**
 * Download a graph as a PNG file on a white background, with a legend above it.
 *
 * @param {object} cfg graph settings as for drawPlot, series with a label
 * @param {string} name file name without extension
 */
export function downloadPlot(cfg, name) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;left:-9999px;width:900px;height:520px;color:#212529';
    document.body.appendChild(canvas);
    drawPlot(canvas, cfg);
    const out = document.createElement('canvas');
    const legend = 20 * cfg.series.length + 8;
    out.width = canvas.width;
    out.height = canvas.height + legend * (window.devicePixelRatio || 1);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, out.height - canvas.height);
    const ratio = window.devicePixelRatio || 1;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.font = '13px sans-serif';
    cfg.series.forEach((series, i) => {
        ctx.fillStyle = series.colour;
        ctx.fillRect(70, 8 + 20 * i, 24, 4);
        ctx.fillStyle = '#212529';
        ctx.fillText(series.label || '', 102, 14 + 20 * i);
    });
    canvas.remove();
    out.toBlob((blob) => blob && download(blob, name + '.png'), 'image/png');
}
