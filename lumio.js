Lumio.elements = [];

function Lumio(options = {}) {
    this.opt = Object.assign(
        {
            destroyOnClose: true,
            footer: false,
            cssClass: [],
            closeMethods: ["button", "overlay", "escape"],
        },
        options
    );
    this.template = document.querySelector(`#${this.opt.templateId}`);

    if (!this.template) {
        console.error(`#${this.opt.templateId} does not exist!`);
        return;
    }

    const { closeMethods } = this.opt;

    this._allowButtonClose = closeMethods.includes("button");
    this._allowBackdropClose = closeMethods.includes("overlay");
    this._allowEscapeClose = closeMethods.includes("escape");

    this._footerButtons = [];

    this._handleEscapeKey = this._handleEscapeKey.bind(this);
}

Lumio.prototype._build = function () {
    const templateContent = this.template.content.cloneNode(true);

    // Create modal element
    this._backdrop = document.createElement("div");
    this._backdrop.className = "lumio__backdrop";

    const container = document.createElement("div");
    container.className = "lumio__container";

    this.opt.cssClass.forEach((className) => {
        if (typeof className === "string") {
            container.classList.add(className);
        }
    });

    if (this._allowButtonClose) {
        const closeBtn = this._createButton("&times", "lumio__close", () =>
            this.close()
        );
        container.append(closeBtn);
    }

    const modalContent = document.createElement("div");
    modalContent.className = "lumio__content";

    //Append content and element

    modalContent.append(templateContent);
    container.append(modalContent);

    if (this.opt.footer) {
        this._modalFooter = document.createElement("div");
        this._modalFooter.className = "lumio__footer";

        this._renderFooterContent();

        this._renderFooterButtons();

        container.append(this._modalFooter);
    }

    this._backdrop.append(container);
    document.body.append(this._backdrop);
};

Lumio.prototype.setFooterContent = function (html) {
    this._footerContent = html;
    this._renderFooterContent();
};

Lumio.prototype.addFooterButton = function (title, cssClass, callback) {
    const button = this._createButton(title, cssClass, callback);
    this._footerButtons.push(button);
    this._renderFooterButtons();
};

Lumio.prototype._renderFooterContent = function () {
    if (this._modalFooter && this._footerContent) {
        this._modalFooter.innerHTML = this._footerContent;
    }
};

Lumio.prototype._renderFooterButtons = function () {
    if (this._modalFooter) {
        this._footerButtons.forEach((button) => {
            this._modalFooter.append(button);
        });
    }
};

Lumio.prototype._createButton = (title, cssClass, callback) => {
    const button = document.createElement("button");
    button.innerHTML = title;
    button.className = cssClass;
    button.onclick = callback;

    return button;
};

Lumio.prototype.open = function () {
    Lumio.elements.push(this);

    if (!this._backdrop) {
        this._build();
    }

    setTimeout(() => {
        this._backdrop.classList.add("lumio--show");
    }, 0);

    document.body.classList.add("lumio--no-scroll");
    document.body.style.paddingRight = this._getScrollBarWidth() + "px";

    //Attach events listener

    if (this._allowBackdropClose) {
        this._backdrop.onclick = (e) => {
            if (e.target === this._backdrop) {
                this.close();
            }
        };
    }

    if (this._allowEscapeClose) {
        document.addEventListener("keydown", this._handleEscapeKey);
    }

    this._onTransitionEnd(this.opt.onOpen);

    return this._backdrop;
};

Lumio.prototype._handleEscapeKey = function (e) {
    const lastModal = Lumio.elements[Lumio.elements.length - 1];
    if (e.key === "Escape" && this === lastModal) {
        this.close();
    }
};

Lumio.prototype._onTransitionEnd = function (callback) {
    this._backdrop.ontransitionend = (e) => {
        if (e.propertyName !== "transform") return;
        if (typeof callback === "function") callback();
    };
};

Lumio.prototype.close = function (destroy = this.opt.destroyOnClose) {
    Lumio.elements.pop();

    this._backdrop.classList.remove("lumio--show");

    if (this._allowEscapeClose) {
        document.removeEventListener("keydown", this._handleEscapeKey);
    }

    this._onTransitionEnd(() => {
        if (this._backdrop && destroy) {
            this._backdrop.remove();
            this._backdrop = null;
            this._modalFooter = null;
        }
        if (!Lumio.elements.length) {
            document.body.classList.remove("lumio--no-scroll");
            document.body.style.paddingRight = "";
        }

        if (typeof this.opt.onClose === "function") return this.opt.onClose();
    });
};

Lumio.prototype.destroy = function () {
    this.close(true);
};

Lumio.prototype._getScrollBarWidth = function () {
    if (this._scrollBarWidth) {
        return this._scrollBarWidth;
    }

    const div = document.createElement("div");
    Object.assign(div.style, {
        position: "absolute",
        top: "-99999px",
        overflow: "scroll",
    });
    document.body.appendChild(div);

    this._scrollBarWidth = div.offsetWidth - div.clientWidth;

    document.body.removeChild(div);

    return this._scrollBarWidth;
};
