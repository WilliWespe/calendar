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
                <div id="window-header">
                    <div id="window-title">${windowTitle}</div>
                    <div id="window-close">✖</div>
                </div>
                <div id="window-content-box">
                    <div id="window-content">${windowContent}</div>
                </div>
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