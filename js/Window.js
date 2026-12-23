class Window{

    constructor(){

        this.title = new String();
        this.content = new String();
        this.history = [];
        this.id = "window";
    }

    render(windowTitle, windowContent){
        this.destroy();

        // 1. Create the HTML string without the inline onclick attribute
        const windowHtml = `
            <div id="${this.id}">

                <header id="window-header">
                    <div id="window-close">&#10006;</div>
                    <div id="window-title">${windowTitle}</div>
                </header>

                <div id="window-body">
                    <div id="window-content">
                        ${windowContent}
                    </div>
                </div>

                <footer id="window-footer">
                    <div id="window-history-back" class="footer-cell footer-cell--arrow">&lt;</div>
                    <div class="footer-cell footer-cell--search">
                        <button class="footer-search-button">
                            <label for="search-bar">search</label>
                            <span class="search-glass"></span>
                        </button>
                    </div>
                    <div class="footer-cell footer-cell--controls">#</div>
                    <div id="window-history-forward" class="footer-cell footer-cell--arrow">&gt;</div>
                </footer>

            </div>
        `;

        this.history.push([windowTitle, windowContent]);

        // 2. Convert string to a jQuery object, find the close button, and bind the click event safely
        const $window = $(windowHtml);
        $window.find("#window-close").on("click", () => {
            this.destroy(); 
        });

        // 3. Prepend the fully functional jQuery element to the body
        $("body").prepend($window);

        $window.draggable();
    }

    destroy(){
        $("#"+this.id).remove();
    }

}