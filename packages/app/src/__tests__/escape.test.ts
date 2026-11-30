// @vitest-environment jsdom
// escape.test.ts — lib/escape.ts: whether an Escape was already used (review
// C10 slice 4).
import { describe, expect, it } from 'vitest';
import { escapeUsed } from '../lib/escape';

function dom(html: string): HTMLElement {
    const root = document.createElement('div');
    root.innerHTML = html;
    return root;
}

describe('escapeUsed', () => {
    it('an Escape nobody prevented is not used', () => {
        const el = document.createElement('button');
        expect(escapeUsed({ defaultPrevented: false, target: el })).toBe(false);
    });

    it('a prevented Escape outside any editor is used (a menu, a field)', () => {
        const el = document.createElement('input');
        expect(escapeUsed({ defaultPrevented: true, target: el })).toBe(true);
    });

    it('ProseMirror prevents every Escape in its text: that alone is not "used"', () => {
        const root = dom('<div class="tiptap ProseMirror" contenteditable="true"><p><strong id="t">x</strong></p></div>');
        expect(escapeUsed({ defaultPrevented: true, target: root.querySelector('#t') })).toBe(false);
        expect(escapeUsed({ defaultPrevented: true, target: root.querySelector('.ProseMirror') })).toBe(false);
    });

    it('a field inside an editor node view (contenteditable=false) that prevents Escape has used it', () => {
        const root = dom(
            '<div class="tiptap ProseMirror" contenteditable="true"><p><span contenteditable="false"><math-field id="m"></math-field></span></p></div>',
        );
        expect(escapeUsed({ defaultPrevented: true, target: root.querySelector('#m') })).toBe(true);
    });
});
