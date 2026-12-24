class Month{

    /**
     * Creates a Month model representing one column in the calendar grid.
     *
     * @param {number} id - Zero-based month index (0 = January .. 11 = December).
     */
    constructor(id){
        this.id = id;
        this.cells = new Map();
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Appends this month's column container element to `#calendar-container` in the DOM.
     *
     * @returns {void}
     */
    materialize(){
        // Create new month column
        var monthColumnHTML = `
            <div class="month-column" id="`+this.getHTMLID()+`"></div>
        `;

        $("#calendar-container").append(monthColumnHTML);   
    }

    /* ---------------------------------------------------------------------------------------------------------------- */
    
    /**
     * Returns the month's zero-based index.
     *
     * @returns {number} Month index (0-11).
     */
    getID(){
        return this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the DOM element ID attribute value for this month column.
     *
     * @returns {string} HTML ID prefixed with "month-".
     */
    getHTMLID(){
        return 'month-'+this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Registers a Cell instance belonging to this month column.
     *
     * @param {Cell} cell - The Cell to add.
     * @returns {void}
     */
    addCell(cell){
        this.cells.set(cell.getID(), cell);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns all Cell instances belonging to this month column.
     *
     * @returns {Map<string, Cell>} Map of cell IDs to Cell objects.
     */
    getCells() { 
        return this.cells; 
    }
}