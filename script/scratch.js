import {numToHunString} from './util.js';
export {ScratchPad, Point};

function overlaps(r1, r2) {
	const c1 = r1.corners;
	const c2 = r2.corners;
	for (let i=0; i<4; i++) {
		if (r1.contains(c2[i])) {
			return true;
		}
		if (r2.contains(c1[i])) {
			return true;
		}
	}
	return false;
}

class Point {
	constructor(x, y) {
		this.x = x;
		this.y = y;
	}

	add(p) {
		return new Point(this.x + p.x, this.y + p.y);
	}

	clone() {
		return new Point(this.x, this.y);
	}

	sub(p) {
		return new Point(this.x - p.x, this.y - p.y);
	}
}

class Rect {
	constructor(topLeft, w, h) {
		this.topLeft = topLeft.clone();
		this.width = w;
		this.height = h;
	}

	contains(p) {
		return p.x >= this.topLeft.x && p.x <= (this.topLeft.x + this.width) &&
			p.y >= this.topLeft.y && p.y <= (this.topLeft.y + this.height);
	}

	get corners() {
		return [this.topLeft.clone(), 
			new Point(this.topLeft.x, this.topLeft.y+this.height),
			new Point(this.topLeft.x+this.width, this.topLeft.y+this.height),
			new Point(this.topleft.x+this.width, this.topLeft.y)];
	}
}

class Humber {
	constructor(scratch, num) {
		this.scratch = scratch;
		this.num = num;
		// For measuring text
		this.ctx = document.createElement('canvas').getContext('2d');
		this.ctx.font = '24px HunimalSans';
		const tm = this.ctx.measureText(numToHunString(this.num));
		// Find location that doesn't overlap any other text
		// Fail to find results in overlap, but that's okay
		outer:
		for (let iter = 0; iter < 10; iter++) {
			this.topLeft = new Point(
				Math.random()*(this.scratch.canvas.width-tm.width),
				Math.random()*(this.scratch.canvas.height
					-tm.actualBoundingBoxAscent
					-tm.actualBoundingBoxDescent));
			const rect = this.rect;
			for (let i=0; i<this.scratch.hums; i++) {
				if (overlaps(rect, this.scratch.hums[i].rect)) {
					continue outer;
				}
			}
			break;
		}
	}

	draw(ctx) {
		ctx.font = '24px HunimalSans';
		const text = numToHunString(this.num);
		const tm = ctx.measureText(text);
		ctx.fillStyle = '#000';
		ctx.fillText(text, this.topLeft.x, this.topLeft.y + tm.actualBoundingBoxAscent);
		if (this.selected) {
			const rect = this.rect;
			ctx.strokeStyle = '#f00';
			ctx.lineWidth = 1;
			ctx.strokeRect(rect.topLeft.x, rect.topLeft.y, rect.width, rect.height);
		}
	}

	keydown(e) {
		if (!this.selected) {
			return false;
		}
		if ('123456789'.includes(e.key)) {
			this.num = this.num*10 + parseInt(e.key);
			return true;
		}
		if (e.key == 'Backspace') {
			this.num = Math.floor(this.num/10);
			if (this.num == 0) {
				this.scratch.remove(this);
			}
			return true;
		}
	}

	mousedown(p) {
		this.selected = this.rect.contains(p);
		this.dragging = this.selected;
		this.prev = p.clone();
		return this.seleted;
	}

	mouseup() {
		this.dragging = false;
	}

	mouseout() {
		this.dragging = false;
	}

	mousemove(p) {
		if (!this.dragging) {
			return;
		}
		const delta = p.sub(this.prev);
		this.topLeft = this.topLeft.add(delta);
		this.prev = this.topLeft.clone();
	}

	get rect() {
		this.ctx.font = '24px HunimalSans';
		const text = numToHunString(this.num);
		const tm = this.ctx.measureText(text);
		return new Rect(this.topLeft, tm.width, tm.actualBoundingBoxAscent+tm.actualBoundingBoxDescent);
	}
}

class ScratchPad {
	constructor(canvas) {
		this.hums = [];
		this.canvas = canvas;
	}

	keydown(e) {
		if (!('0123456789'.includes(e.key)) && e.key != 'Backspace') {
			return false;
		}
		const sel = this.selected;
		if (!sel) {
			if (e.key == 'Backspace') {
				return false;
			}
			const hum = new Humber(this, parseInt(e.key));
			this.hums.push(hum);
			hum.selected = true;
			this.repaint();
			return true;
		} else {
			const hit = sel.keydown(e);
			this.repaint();
			return hit;
		}
	}

	mousedown(p) {
		let prev = null;
		for (let i=0; i<this.hums.length; i++) {
			const hit = this.hums[i].mousedown(p);
			if (!hit) {
				continue;
			}
			if (prev) {
				prev.selected = false;
			}
			prev = this.hums[i];
		}
		this.repaint();
		return prev != null;
	}

	mousemove(p) {
		this.hums.forEach(h => h.mousemove(p));
		this.repaint();
	}
	
	mouseup() {
		this.hums.forEach(h => h.mouseup());
	}
	
	mouseout() {
		this.hums.forEach(h => h.mouseout());
	}

	remove(hum) {
		for (let i=0; i<this.hums.length; i++) {
			if (this.hums[i] == hum) {
				this.hums.splice(i, 1);
				break;
			}
		}
	}

	repaint() {
		const ctx = this.canvas.getContext('2d');
		ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
		this.hums.forEach(h => h.draw(ctx));
	}

	get selected() {
		for (let i=0; i<this.hums.length; i++) {
			if (this.hums[i].selected) {
				return this.hums[i];
			}
		}
		return null;
	}
}
