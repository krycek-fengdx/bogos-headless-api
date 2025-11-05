import { Fragment, useEffect } from "react";

import Glider from "../libs/glider/glider";
import {
  BOGOSCartMessageParams,
  FGObject,
  FGSECOMAPPType,
  FG_EVENTS,
  LogType,
} from "../types/bogos";
import { customLog } from "../utils";

declare global {
  interface Window {
    FGSECOMAPP: FGSECOMAPPType;
  }
}

const BOGOSCartMessage = (props: BOGOSCartMessageParams) => {
  /* Props */
  const { delay } = props;

  /* Vars */
  const event = FG_EVENTS.END_PROCESS_CART;

  const handleCartMsg = (e?: Event) => {
    try {
      const msgs = e
        ? (e as CustomEvent)?.detail?.data
        : (typeof window !== "undefined" && window?.FGSECOMAPP?.cart_message) ??
          []; // bogosCheckCartMessage(props);
      renderCartMsg(msgs);
    } catch (e) {
      customLog("BOGOS track: cart message", LogType.ERROR, e);
    }
  };

  useEffect(() => {
    handleCartMsg();
    document.addEventListener(event, handleCartMsg);

    return () => {
      document.removeEventListener(event, handleCartMsg);
    };
  }, []);

  const renderCartMsg = (messages: FGObject[]) => {
    const promotion_message =
      typeof window !== "undefined" &&
      window?.FGSECOMAPP?.appearance?.promotion_message;

    let template = "";
    if (
      messages?.length > 0 &&
      promotion_message &&
      promotion_message?.show_on_cart_page
    ) {
      template = `<div
            id="sca-promotion-glider"
            class="glider sca-promotion-glider"
        >
            ${messages
              .map(
                (message) => `
                    <p class="content-promotion-message">
                        ${message?.value}
                    </p>`
              )
              .join("")}
        </div>`;
    }

    if (
      typeof window !== "undefined" &&
      typeof window?.FGSECOMAPP !== "undefined"
    )
      window.FGSECOMAPP.configCustomize = {
        ...window.FGSECOMAPP.configCustomize,
        ...props,
      };

    return renderSliderAppearance(template);
  };

  const renderSliderAppearance = (template: string) => {
    try {
      document
        .querySelectorAll(".sca-promotion-message-layout")
        .forEach((layout) => {
          layout.innerHTML = template;
          (layout as HTMLElement).style.display = "";

          const gliderItem = layout.querySelector(".sca-promotion-glider");

          let glider = new Glider(gliderItem);
          let sliderAuto = (slider: any, timeDelay: number) => {
            const slidesCount = slider.track.childElementCount;
            let slideTimeout: NodeJS.Timeout | null = null;
            let nextIndex = 1;

            function slide() {
              slideTimeout = setTimeout(() => {
                if (nextIndex >= slidesCount) {
                  nextIndex = 0;
                }
                slider.scrollItem(nextIndex++);
              }, timeDelay);
            }

            slider.ele.addEventListener("glider-animated", function () {
              window.clearInterval(slideTimeout ?? 0);
              slide();
            });

            slide();
          };

          sliderAuto(glider, delay ?? 3000);
        });
    } catch (e) {}
  };

  return (
    <Fragment>
      <div
        id="sca-promotion-message-layout"
        className="sca-promotion-message-layout"
        style={{ display: "none" }}
      ></div>
    </Fragment>
  );
};

export default BOGOSCartMessage;
