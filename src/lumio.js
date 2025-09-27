class Lumio {
    static elements = [];

    constructor(options = {}) {
        if (!options.content && !options.templateId) {
            console.error("You must provide one of 'content' or 'templateId'.");
            return;
        }

        if (options.content && options.templateId) {
            options.templateId = null;
            console.warn(
                "Both 'content' and 'templateId' are specified. 'content' will take precedence, and 'templateId' will be ignored."
            );
        }

        if (options.templateId) {
            this.template = document.querySelector(`#${options.templateId}`);

            if (!this.template) {
                console.error(`#${options.templateId} does not exist!`);
                return;
            }
        }

        this.opt = Object.assign(
            {
                enableScrollLock: true,
                destroyOnClose: true,
                footer: false,
                cssClass: [],
                closeMethods: ["button", "overlay", "escape"],
                scrollLockTarget: () => document.body,
            },
            options
        );

        this.content = this.opt.content;
        const { closeMethods } = this.opt;
        this._allowButtonClose = closeMethods.includes("button");
        this._allowBackdropClose = closeMethods.includes("overlay");
        this._allowEscapeClose = closeMethods.includes("escape");

        this._footerButtons = [];
    }

    _build() {
        const contentNode = this.content
            ? document.createElement("div")
            : this.template.content.cloneNode(true);

        if (this.content) {
            contentNode.innerHTML = this.content;
        }

        // Create modal elements
        this._backdrop = document.createElement("div");
        this._backdrop.className = "lumio";

        const container = document.createElement("div");
        container.className = "lumio__container";

        this.opt.cssClass.forEach((className) => {
            if (typeof className === "string") {
                container.classList.add(className);
            }
        });

        if (this._allowButtonClose) {
            const closeBtn = this._createButton("&times;", "lumio__close", () =>
                this.close()
            );
            container.append(closeBtn);
        }

        this._modalContent = document.createElement("div");
        this._modalContent.className = "lumio__content";

        // Append content and elements
        this._modalContent.append(contentNode);
        container.append(this._modalContent);

        if (this.opt.footer) {
            this._modalFooter = document.createElement("div");
            this._modalFooter.className = "lumio__footer";

            this._renderFooterContent();
            this._renderFooterButtons();

            container.append(this._modalFooter);
        }

        this._backdrop.append(container);
        document.body.append(this._backdrop);
    }

    setContent(content) {
        this.content = content;
        if (this._modalContent) {
            this._modalContent.innerHTML = this.content;
        }
    }

    setFooterContent(content) {
        this._footerContent = content;
        this._renderFooterContent();
    }

    addFooterButton(title, cssClass, callback) {
        const button = this._createButton(title, cssClass, callback);
        this._footerButtons.push(button);
        this._renderFooterButtons();
    }

    _renderFooterContent() {
        if (this._modalFooter && this._footerContent) {
            this._modalFooter.innerHTML = this._footerContent;
        }
    }

    _renderFooterButtons() {
        if (this._modalFooter) {
            this._footerButtons.forEach((button) => {
                this._modalFooter.append(button);
            });
        }
    }

    _createButton(title, cssClass, callback) {
        const button = document.createElement("button");
        button.className = cssClass;
        button.innerHTML = title;
        button.onclick = callback;

        return button;
    }

    open() {
        Lumio.elements.push(this);

        if (!this._backdrop) {
            this._build();
        }

        setTimeout(() => {
            this._backdrop.classList.add("lumio--show");
        }, 0);

        // Disable scrolling
        if (Lumio.elements.length === 1 && this.opt.enableScrollLock) {
            const target = this.opt.scrollLockTarget();

            if (this._hasScrollbar(target)) {
                target.classList.add("lumio--no-scroll");
                const targetPadRight = parseFloat(
                    getComputedStyle(target).paddingRight
                );
                target.style.paddingRight =
                    targetPadRight + this._getScrollbarWidth() + "px";
            }
        }

        // Attach event listeners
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
    }

    _hasScrollbar(target) {
        if ([document.documentElement, document.body].includes(target)) {
            return (
                document.documentElement.scrollHeight >
                    document.documentElement.clientHeight ||
                document.body.scrollHeight > document.body.clientHeight
            );
        }
        return target.scrollHeight > target.clientHeight;
    }

    _handleEscapeKey = (e) => {
        const lastModal = Lumio.elements[Lumio.elements.length - 1];
        if (e.key === "Escape" && this === lastModal) {
            this.close();
        }
    };

    _onTransitionEnd(callback) {
        this._backdrop.ontransitionend = (e) => {
            if (e.propertyName !== "transform") return;
            if (typeof callback === "function") callback();
        };
    }

    close(destroy = this.opt.destroyOnClose) {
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

            // Enable scrolling
            if (this.opt.enableScrollLock && !Lumio.elements.length) {
                const target = this.opt.scrollLockTarget();

                if (this._hasScrollbar(target)) {
                    target.classList.remove("lumio--no-scroll");
                    target.style.paddingRight = "";
                }
            }

            if (typeof this.opt.onClose === "function") this.opt.onClose();
        });
    }

    destroy() {
        this.close(true);
    }

    _getScrollbarWidth() {
        if (this._scrollbarWidth) return this._scrollbarWidth;

        const div = document.createElement("div");
        Object.assign(div.style, {
            overflow: "scroll",
            position: "absolute",
            top: "-9999px",
        });

        document.body.appendChild(div);
        this._scrollbarWidth = div.offsetWidth - div.clientWidth;
        document.body.removeChild(div);

        return this._scrollbarWidth;
    }
}
