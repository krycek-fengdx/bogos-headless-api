import { Fragment, useCallback, useEffect, useState } from "react";

import {
  BogosCheckProductHasGiftsParams,
  FGSECOMAPPType,
  FG_EVENTS,
  GiftProduct,
  LogType,
} from "../types/bogos";
import { bogosCheckProductHasGifts, customLog } from "../utils";

declare global {
  interface Window {
    FGSECOMAPP: FGSECOMAPPType;
  }
}

const BOGOSGiftIcon = (props: BogosCheckProductHasGiftsParams) => {
  /* States */
  const [gifts, setGifts] = useState<GiftProduct[]>([]);

  /* Vars */
  const event = FG_EVENTS.BOGOS_DATA_LOADED;

  const handleGiftIcon = async (e?: Event) => {
    try {
      setGifts(await bogosCheckProductHasGifts(props));
    } catch (e) {
      customLog("BOGOS track: gift icon", LogType.ERROR, e);
    }
  };

  useEffect(() => {
    handleGiftIcon();
  }, [props.selectedVariant?.id]);

  useEffect(() => {
    handleGiftIcon();
    document.addEventListener(event, handleGiftIcon);

    return () => {
      document.removeEventListener(event, handleGiftIcon);
    };
  }, []);

  const renderGiftIcon = useCallback(() => {
    try {
      const gift_icon =
        typeof window !== "undefined" &&
        window?.FGSECOMAPP?.appearance?.gift_icon?.product_page?.gift_icon;

      let templateGiftIcon = <></>;
      if (gifts?.length > 0 && gift_icon && gift_icon?.status) {
        const giftIcon = window?.FGSECOMAPP?.giftIcon;
        templateGiftIcon = (
          <div className="sca-gift-icon-collection-page">
            <img
              src={giftIcon}
              alt="free-gift-icon"
              className="sca-gift-icon-collection-img"
            />
          </div>
        );
        switch (props?.page) {
          case "product":
            templateGiftIcon = (
              <div id="sca-gift-icon">
                <img
                  src={giftIcon}
                  alt="free-gift-icon"
                  className="sca-gift-icon-img"
                />
              </div>
            );
            break;
          case "collection":
            templateGiftIcon = (
              <div className="sca-gift-icon-collection-page">
                <img
                  src={giftIcon}
                  alt="free-gift-icon"
                  className="sca-gift-icon-collection-img"
                />
              </div>
            );
            break;
          default:
            break;
        }
      }

      if (
        typeof window !== "undefined" &&
        typeof window?.FGSECOMAPP !== "undefined"
      )
        window.FGSECOMAPP.configCustomize = {
          ...window.FGSECOMAPP.configCustomize,
          ...props,
        };

      return templateGiftIcon;
    } catch (e) {
      return "";
    }
  }, [gifts]);

  return <Fragment>{renderGiftIcon()}</Fragment>;
};

export default BOGOSGiftIcon;
