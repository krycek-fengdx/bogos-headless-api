import { Fragment, useEffect } from "react";

import Glider from "../libs/glider/glider";
import {
  BogosCheckProductHasGiftsParams,
  FGSECOMAPPType,
  FG_EVENTS,
  GiftProduct,
  LogType,
} from "../types/bogos";
import {
  bogosCheckProductHasGifts,
  customLog,
  renderOriginalProductTitle,
} from "../utils";

declare global {
  interface Window {
    FGSECOMAPP: FGSECOMAPPType;
  }
}

interface Props extends BogosCheckProductHasGiftsParams {
  numberGiftsThumbnail?: number;
  arrows?: boolean;
  dots?: boolean;
  prefixProduct?: string;
}

const BOGOSGiftThumbnail = (props: Props) => {
  /* Props */
  const {
    numberGiftsThumbnail,
    arrows = true,
    dots = true,
    prefixProduct,
  } = props;

  /* Vars */
  const event = FG_EVENTS.BOGOS_DATA_LOADED;

  const handleGiftThumbnail = async (e?: Event) => {
    try {
      const gifts = await bogosCheckProductHasGifts(props);
      renderGiftThumbnail(gifts);
    } catch (e) {
      customLog("BOGOS track: gift thumbnail", LogType.ERROR, e);
    }
  };

  useEffect(() => {
    handleGiftThumbnail();
  }, [props.selectedVariant?.id]);

  useEffect(() => {
    handleGiftThumbnail();
    document.addEventListener(event, handleGiftThumbnail);

    return () => {
      document.removeEventListener(event, handleGiftThumbnail);
    };
  }, []);

  const renderGiftThumbnail = (gifts: GiftProduct[]) => {
    try {
      const gift_thumbnail =
        typeof window !== "undefined" &&
        window?.FGSECOMAPP?.appearance?.gift_icon?.product_page?.gift_thumbnail;
      if (gifts?.length > 0 && gift_thumbnail && gift_thumbnail?.status) {
        const templateGiftThumbnail = `<div class="sca-gift-thumbnail-title">
            ${gift_thumbnail?.title ?? "Free Gift"}
          </div>

          <div
            class="slide-container"
            id="fg-gift-thumbnail-title"
          >
            <div class="glider-contain">
              <div class="glider sca-list-gift-thumbnail">
                ${gifts
                  .map(
                    (gift) =>
                      `<div
                      class="d-flex product-item"
                    >
                      <a
                        class="gift-original-url"
                        href=${`${prefixProduct ?? "/products/"}${
                          gift.original_product_handle
                        }`}
                        target="_blank"
                      >
                        <img
                          class="product-item-thumbnail sca-gift-image"
                          src=${gift.thumbnail}
                          alt="${renderOriginalProductTitle(gift.title)}"
                        />
                      </a>
                    </div>`
                  )
                  .join("")}
              </div>
              <div
                class=${
                  gifts?.length - 1 >= (numberGiftsThumbnail ?? 3) && arrows
                    ? ""
                    : "sca-d-none"
                }
              >
                <span
                  aria-label="Previous"
                  class="glider-prev nav left-nav btn-nav-slide"
                >
                  ❮
                </span>
                <span
                  aria-label="Next"
                  class="glider-next nav right-nav btn-nav-slide"
                >
                  ❯
                </span>
              </div>
              <div role="tablist" class="dots-thumbnail"></div>
            </div>
          </div>`;

        return renderSliderAppearance(gifts.length, templateGiftThumbnail);
      }

      return renderSliderAppearance(0);
    } catch (e) {}
  };

  const renderSliderAppearance = (
    gifts: number,
    templateGiftThumbnail?: string
  ) => {
    try {
      const { appearance } = window.FGSECOMAPP;
      const gift_thumbnail =
        appearance?.gift_icon?.product_page?.gift_thumbnail;
      // render gift-thumbnail
      const thumbnailSection = document.querySelector(
        "#sca-gift-thumbnail"
      ) as HTMLElement;

      if (thumbnailSection && templateGiftThumbnail) {
        thumbnailSection.innerHTML = templateGiftThumbnail;
        thumbnailSection.style.display = "";

        const sliderThumbnailDiv = document.querySelector(
          "#fg-gift-thumbnail-title"
        ) as HTMLElement;
        if (sliderThumbnailDiv) {
          switch (`${gift_thumbnail?.size}`) {
            case "32":
              sliderThumbnailDiv.style.maxWidth = "50%";
              break;
            case "50":
              sliderThumbnailDiv.style.maxWidth = "60%";
              break;
            case "100":
              sliderThumbnailDiv.style.maxWidth = "70%";
              break;
            case "160":
              sliderThumbnailDiv.style.maxWidth = "80%";
              break;
            case "240":
              sliderThumbnailDiv.style.maxWidth = "100%";
              break;
            default:
              sliderThumbnailDiv.style.maxWidth = "60%";
          }
        }

        if (
          typeof window !== "undefined" &&
          typeof window?.FGSECOMAPP !== "undefined"
        )
          window.FGSECOMAPP.configCustomize = {
            ...window.FGSECOMAPP.configCustomize,
            ...props,
            items: gifts,
          };

        if (gifts - 1 >= (numberGiftsThumbnail ?? 3)) {
          new Glider(
            document.querySelector(
              "#fg-gift-thumbnail-title .sca-list-gift-thumbnail"
            ),
            {
              slidesToShow: numberGiftsThumbnail ?? 3,
              slidesToScroll: 1,
              draggable: true,
              dots: dots ? "#fg-gift-thumbnail-title .dots-thumbnail" : null,
              arrows: arrows
                ? {
                    prev: "#fg-gift-thumbnail-title .glider-prev",
                    next: "#fg-gift-thumbnail-title .glider-next",
                  }
                : null,
            }
          );
        } else {
          if (sliderThumbnailDiv) {
            sliderThumbnailDiv.style.maxWidth = "100%";
          }

          const scaListGiftThumbnail = document.querySelector(
            "#fg-gift-thumbnail-title .sca-list-gift-thumbnail"
          ) as HTMLElement;
          if (scaListGiftThumbnail) {
            scaListGiftThumbnail.style.display = "flex";
          }
        }
      } else if (thumbnailSection) {
        thumbnailSection.style.display = "none";
        thumbnailSection.innerHTML = "";
      }
    } catch (e) {}
  };

  return (
    <Fragment>
      <div id="sca-gift-thumbnail" style={{ display: "none" }}></div>
    </Fragment>
  );
};

export default BOGOSGiftThumbnail;
