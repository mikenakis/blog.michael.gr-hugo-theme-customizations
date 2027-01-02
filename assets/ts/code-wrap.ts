/* michael.gr: [Claude] Sets the places where the lines of a code block with `wrap=true` may break: after a run of
   characters that are not letters or digits (spaces, punctuation, operators), and never inside such a run, so that
   `=>` or `!=` is never split in two.
   The browser would also break after every space and after some punctuation, and no CSS turns that off while keeping
   the breaks that we want, so each line is cut into atoms, each being a word of letters and digits followed by the run
   of other characters after it, and each atom goes in a `span.wrap-atom`, which article.scss makes an inline block.
   The browser breaks a line only between inline blocks, and inside one only when the atom is wider than a whole row.
   The atoms add elements but no characters, so the text of the code, as copied with the copy button or with the mouse,
   stays the same. */
export function setupCodeWrap() {
    document.querySelectorAll<HTMLElement>('.article-content .highlight[wrap="true"] span.cl').forEach(wrapAtoms);
}

/* michael.gr: [Claude] An atom is a word of letters and digits with the run of other characters after it, or a run
   of other characters alone at the start of a line.
   A line break is left outside the atoms, because a line break inside an inline block would make the block two rows
   high. */
const atomPattern = /[\p{L}\p{N}]+[^\p{L}\p{N}\n]*|[^\p{L}\p{N}\n]+|\n/gu;

interface Piece {
    text: string;
    className: string | null;
}

/* michael.gr: [Claude] Cuts the code of one line (a `span.cl`, which holds text and the token spans of Chroma) into
   atoms. */
function wrapAtoms(line: HTMLElement) {
    /* michael.gr: [Claude] Leave the line alone if it is not made of text and token spans that hold only text, since
       that is the only structure that Chroma is known to produce, and the only one that the code below rebuilds. */
    const pieces: Piece[] = [];
    for (const child of Array.from(line.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE)
            pieces.push({ text: child.textContent ?? '', className: null });
        else if (child instanceof HTMLSpanElement && child.childElementCount === 0 && child.attributes.length <= 1)
            pieces.push({ text: child.textContent ?? '', className: child.className });
        else
            return;
    }
    const text = pieces.map(piece => piece.text).join('');
    const nodes: Node[] = [];
    for (const match of text.matchAll(atomPattern)) {
        const start = match.index;
        const end = start + match[0].length;
        if (match[0] === '\n') {
            nodes.push(document.createTextNode('\n'));
            continue;
        }
        const atom = document.createElement('span');
        atom.className = 'wrap-atom';
        appendSlice(atom, pieces, start, end);
        nodes.push(atom);
    }
    line.replaceChildren(...nodes);
}

/* michael.gr: [Claude] Appends to the parent the characters from start to end of the text of the pieces, each with
   the class of its token. */
function appendSlice(parent: HTMLElement, pieces: Piece[], start: number, end: number) {
    let pieceStart = 0;
    for (const piece of pieces) {
        const pieceEnd = pieceStart + piece.text.length;
        const from = Math.max(start, pieceStart);
        const to = Math.min(end, pieceEnd);
        if (from < to) {
            const slice = piece.text.slice(from - pieceStart, to - pieceStart);
            if (piece.className === null)
                parent.appendChild(document.createTextNode(slice));
            else {
                const token = document.createElement('span');
                token.className = piece.className;
                token.textContent = slice;
                parent.appendChild(token);
            }
        }
        pieceStart = pieceEnd;
    }
}
