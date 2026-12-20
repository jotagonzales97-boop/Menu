/** The parts of StPageFlip (MIT, github.com/Nodlik/StPageFlip) that the notebook uses; the package ships no types. */
declare module 'page-flip/dist/js/page-flip.module.js' {
  export class PageFlip {
    constructor(block: HTMLElement, settings: Record<string, number | string | boolean>);
    loadFromHTML(pages: NodeListOf<HTMLElement>): void;
    on(event: 'flip', run: (e: { data: number }) => void): void;
    flipNext(): void;
    flipPrev(): void;
    flip(page: number): void;
    turnToPage(page: number): void;
    getCurrentPageIndex(): number;
    getRender(): { render: (time: number) => void };
    destroy(): void;
  }
}
