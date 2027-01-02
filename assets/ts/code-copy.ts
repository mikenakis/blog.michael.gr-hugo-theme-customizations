import * as params from '@params';
import { setupCodeWrap } from './code-wrap';

/* michael.gr: [Claude] The copy button shows an icon instead of the word "Copy": two rounded squares, one over the
   other at an offset, like the copy button on the code blocks of the Claude desktop app.
   The front square is drawn whole, and the back square only where it shows from behind the front square. */
const copyIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    + ' stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2.5"/>'
    + '<path d="M15.5 8.5v-3a2.5 2.5 0 0 0-2.5-2.5h-7.5a2.5 2.5 0 0 0-2.5 2.5v7.5a2.5 2.5 0 0 0 2.5 2.5h3"/>'
    + '</svg>';

/* michael.gr: [Claude] After a successful copy, the button shows a check mark for a moment. */
const copiedIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    + ' stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M4.5 12.5l5 5 10-11"/>'
    + '</svg>';

export function setupCodeCopy() {
    /* michael.gr: [Claude] Set the break points of the code blocks that wrap here, because setupCodeCopy is what
       main.ts of the theme calls on the pages that have code blocks. */
    setupCodeWrap();

    /**
     * Add copy button to code block
    */
    const copyText = params.codeblock.copy,
        copiedText = params.codeblock.copied;

    /* michael.gr: [Claude] Give a copy button to the code blocks that Chroma highlighted, which sit in a
       `div.highlight`.
       When the block has line numbers, the `div.highlight` holds a table with the line numbers in one `code` element
       and the code in another, and only the one with the code has `data-lang`, unless the block has no language. */
    document.querySelectorAll<HTMLElement>('.article-content div.highlight').forEach(highlight => {
        /* michael.gr: [Claude] A block with `wrap=true` and line numbers is a table with one row per line (see
           render-codeblock.html), which has no `code` element, so its text is put together from the cells of the
           code, leaving out the cells of the line numbers.
           The text of every line but the last ends with its line break, so the texts of the lines are joined with
           nothing in between. */
        const lineRows = highlight.querySelector('table.lnrows');
        if (lineRows) {
            const codeCells = lineRows.querySelectorAll('td.lnrows-code');
            addCopyButton(highlight, () => Array.from(codeCells, cell => cell.textContent ?? '').join(''), copyText,
                copiedText);
            return;
        }
        const codeBlocks = highlight.querySelectorAll('code');
        const codeBlock = highlight.querySelector('code[data-lang]') ?? codeBlocks[codeBlocks.length - 1];
        if (!codeBlock) return;
        addCopyButton(highlight, () => codeBlock.textContent ?? '', copyText, copiedText);
    });

    /* michael.gr: [Claude] Give a copy button to the other code blocks too: the fenced code blocks without a language,
       which Chroma leaves alone because `guessSyntax` is off, and the indented code blocks.
       Such a block is a bare `pre`, which scrolls sideways, so the button goes on a wrapper around the `pre`, or else
       it would scroll away with the code. */
    document.querySelectorAll<HTMLElement>('.article-content pre').forEach(pre => {
        if (pre.closest('.highlight')) return;
        const codeBlock = pre.querySelector(':scope > code');
        if (!codeBlock) return;
        const wrapper = document.createElement('div');
        wrapper.classList.add('codeblock');
        pre.replaceWith(wrapper);
        wrapper.appendChild(pre);
        addCopyButton(wrapper, () => codeBlock.textContent ?? '', copyText, copiedText);
    });
};

function addCopyButton(container: HTMLElement, getText: () => string, copyText: string, copiedText: string) {
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.innerHTML = copyIcon;
    copyButton.title = copyText;
    copyButton.setAttribute('aria-label', copyText);
    copyButton.classList.add('copyCodeButton');
    container.appendChild(copyButton);

    copyButton.addEventListener('click', () => {
        copyToClipboard(getText())
            .then(() => {
                copyButton.innerHTML = copiedIcon;
                copyButton.title = copiedText;
                copyButton.setAttribute('aria-label', copiedText);

                setTimeout(() => {
                    copyButton.innerHTML = copyIcon;
                    copyButton.title = copyText;
                    copyButton.setAttribute('aria-label', copyText);
                }, 1000);
            })
            .catch(err => {
                alert(err)
                console.log('Something went wrong', err);
            });
    });
}

/* michael.gr: [Claude] PEARL: browsers offer the Clipboard API only to pages served over HTTPS or from localhost, so
   a page served over plain HTTP, such as a preview of the blog served to another machine on the local network, has
   no `navigator.clipboard`.
   On such a page, the text is copied the old way instead, by selecting it in a hidden `textarea`. */
function copyToClipboard(text: string): Promise<void> {
    if (navigator.clipboard)
        return navigator.clipboard.writeText(text);
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();
    const copied = document.execCommand('copy');
    textArea.remove();
    return copied ? Promise.resolve() : Promise.reject(new Error('The browser refused to copy the text.'));
}
