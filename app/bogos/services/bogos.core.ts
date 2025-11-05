import {
  AttributeInput,
  Cart,
  CartLineInput,
  CartLineUpdateInput,
  Customer,
} from '@shopify/hydrogen/storefront-api-types';

import * as LZString from 'lz-string';

import {BogosCredential, StorefrontApiParams} from '../types/shopify';
import {
  checkIsDefaultTitle,
  convertMultiCurrency,
  customLog,
  empty,
  getVariantShopifyId,
  handleStringRegex,
} from '../utils';
import {
  APP_ENV,
  Appearance,
  BogosCheckCartValidParams,
  FGObject,
  FG_EVENTS,
  GiftItem,
  GiftProduct,
  LogType,
  Offer,
  OthersSetting,
  TodayOfferType,
} from '../types/bogos';
import BogosLocal from './bogos.local';
import ConvertData from './convert.data';
import StorefrontApi from './storefront.api';

import {
  FGSECOMAPP_HIDDEN_GIFT_POPUP,
  SCA_CART_ATTRIBUTE,
} from '../constants/state';
import {DEFAULT_TEMPLATE, TodayOfferImgs} from '../constants/template';
import Glider from '../libs/glider/glider.js';
import BogosAPI from './bogos.api';

const DEFAULT_FGSECOMAPP = {
  arrOfferAdded: [],
  CUSTOM_EVENT: FG_EVENTS,
  Glider,
  propertiesBogos: '',
  others: {},
  gifts_id: [],
  is_done_bogos: true,
};

export default class BogosCore {
  private bogosLocal: BogosLocal;
  private bogosAPI: BogosAPI;
  private convertData: ConvertData;
  private storefront: StorefrontApi;
  private others?: OthersSetting;
  private formatter: Intl.NumberFormat;
  private localesFormat: string;

  constructor(
    credential: BogosCredential,
    params: StorefrontApiParams,
    others?: OthersSetting,
  ) {
    this.storefront = new StorefrontApi(credential, params);
    this.bogosAPI = new BogosAPI(credential, others?.env);
    this.convertData = new ConvertData();
    this.bogosLocal = new BogosLocal(this.bogosAPI, this.storefront);
    this.others = {
      isPopUp: true,
      ...others,
      env: this.others?.env ?? APP_ENV.PRODUCTION,
    };
    this.localesFormat = this.others?.localesFormat ?? 'en-US';
    this.formatter = new Intl.NumberFormat(this.localesFormat, {
      style: 'currency',
      currency: this.others?.currencyCode ?? 'USD',
    });

    DEFAULT_FGSECOMAPP.propertiesBogos = LZString.compressToBase64(
      JSON.stringify({
        credential,
        params,
        others,
      }),
    );
    DEFAULT_FGSECOMAPP.others = this.others;
  }

  private createDefault() {
    if (!window.FGSECOMAPP) {
      window.FGSECOMAPP = {
        ...DEFAULT_FGSECOMAPP,
        bogosAPI: this.bogosAPI,
      };
    }
  }

  private async reRenderCart() {
    try {
      if (this.others?.renderCart) {
        this.others?.renderCart();
      }
    } catch (err) {
      customLog('BOGOS track: renderCart function failed', LogType.ERROR, err);
    }
  }

  private async updateCartAttributes() {
    try {
      const {arrOfferAdded, offers, cart} = window.FGSECOMAPP;

      if (this.others?.disableBogosAttrCart || empty(cart?.id)) {
        return;
      }

      const freegiftAttribute = [];
      if (!empty(arrOfferAdded)) {
        freegiftAttribute.push('SECOMAPP_FREEGIFT');

        const idOffersAdded = arrOfferAdded?.map(
          (item) => item.belongs_to_offer,
        );
        offers
          ?.filter((offer) => idOffersAdded?.includes(offer.id))
          .forEach((offer) => {
            let specificLink = offer?.sub_conditions?.specific_link_address;
            if (empty(specificLink)) return;
            freegiftAttribute.push(specificLink);
          });
      }

      freegiftAttribute.sort();
      if (
        freegiftAttribute.toString() ===
        (cart?.attributes.find((item) => item.key === SCA_CART_ATTRIBUTE)
          ?.value ?? '')
      ) {
        return;
      }

      const defaultCartAttributes = (cart?.attributes?.filter(
        (item) => item.key !== SCA_CART_ATTRIBUTE,
      ) ?? []) as [AttributeInput];

      if (!empty(freegiftAttribute))
        defaultCartAttributes.push({
          key: SCA_CART_ATTRIBUTE,
          value: freegiftAttribute.toString(),
        });

      await this.storefront.updateCartAttr({
        cartId: cart?.id,
        attributes: [...defaultCartAttributes],
      });
    } catch (e) {
      customLog('BOGOS track: Update cart.attributes', LogType.ERROR, e);
    }
  }

  private async runBOGOS(isCheckout: boolean = false) {
    try {
      if (!this.isDonePreparing() && !isCheckout) return false;

      customLog('BOGOS track: processing...');
      await this.bogosLocal.prepareBOGOS(window.FGSECOMAPP);

      const rs = await this.bogosAPI.checkAllOffers();

      const {gifts, appearance, cart_message, offers, codes} =
        this.convertData.convertDataBogos(rs);
      window.FGSECOMAPP.appearance = {
        ...window.FGSECOMAPP.appearance,
        ...(appearance as Appearance),
      };
      window.FGSECOMAPP.cart_message = cart_message;
      window.FGSECOMAPP.offers = offers as Offer[];

      document.dispatchEvent(new CustomEvent(FG_EVENTS.BOGOS_DATA_LOADED));
      BogosCore.renderCustomCss(window.FGSECOMAPP.appearance);

      const {add, update, popup} = gifts;
      let isAuto = !empty(add) || !empty(update);
      let rsProcess = null;
      if (!empty(add)) {
        const data = {
          cartId: window.FGSECOMAPP.cart?.id,
          lines: [] as unknown as [CartLineInput],
        };
        data.lines = add?.map((item: any) => {
          customLog(
            `BOGOS track: auto add gift - {${item.variant_id}} {${item.quantity}} {${item.belongs_to_offer}}`,
          );
          return {
            quantity: item.quantity,
            merchandiseId: getVariantShopifyId(item.variant_id),
            attributes: Object.entries(item.properties ?? {}).map(
              ([key, value]) => ({
                key,
                value,
              }),
            ),
          };
        }) as [CartLineInput];

        rsProcess = await this.storefront.addGiftToCart(data);

        isAuto &&= true;
        if (
          empty(rsProcess) ||
          !empty(rsProcess?.data?.cartLinesAdd?.userErrors)
        ) {
          customLog(
            'BOGOS track: Something went wrong with cloned product',
            LogType.ERROR,
            [data, rsProcess?.data],
          );

          isAuto &&= false;
        }
      }

      if (!empty(update)) {
        const data = {
          cartId: window.FGSECOMAPP.cart?.id,
          lines: [] as unknown as [CartLineUpdateInput],
        };
        data.lines = update?.map((item: any) => {
          customLog(
            `BOGOS track: update gift - {${item.variant_id}} {${item.quantity}} {${item.belongs_to_offer}}`,
          );
          return {
            quantity: item.quantity,
            id: item.id,
          };
        }) as [CartLineUpdateInput];

        rsProcess = await this.storefront.updateCart(data);

        isAuto &&= true;
        if (
          empty(rsProcess) ||
          !empty(rsProcess?.data?.cartLinesUpdate?.userErrors)
        ) {
          customLog(
            'BOGOS track: Something went wrong with cloned product',
            LogType.ERROR,
            [data, rsProcess?.data],
          );

          isAuto &&= false;
        }
      }

      if (!empty(popup)) {
        if (window.FGSECOMAPP.isDelayShowAdded) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          window.FGSECOMAPP.isDelayShowAdded = false;
        }

        this.showGiftSlider(popup);

        document.dispatchEvent(
          new CustomEvent(FG_EVENTS.SHOW_GIFT_SLIDER, {
            detail: {
              FGSECOMAPP: window.FGSECOMAPP,
              arrGiftShow: popup,
            },
          }),
        );
      }

      if (isAuto) {
        await this.applyDiscountCodes(codes);

        if (!this.others?.disableReloadCartUpdated) {
          setTimeout(() => {
            window.location.reload();
          }, 500);
        }

        await this.reRenderCart();

        document.dispatchEvent(
          new CustomEvent(FG_EVENTS.CART_AUTO_UPDATED, {
            detail: {
              ...rs,
              FGSECOMAPP: window.FGSECOMAPP,
            },
          }),
        );

        document.dispatchEvent(
          new CustomEvent(FG_EVENTS.GIFT_UPDATED, {
            detail: {
              ...rs,
              is_auto: true,
              FGSECOMAPP: window.FGSECOMAPP,
            },
          }),
        );
      }

      this.renderTodayOffer();
      customLog(`BOGOS track: done!`);
      document.dispatchEvent(
        new CustomEvent(FG_EVENTS.END_PROCESS_CART, {
          detail: {
            cart_message: window.FGSECOMAPP.appearance?.promotion_message,
            data: cart_message,
          },
        }),
      );
      this.updateCartAttributes().then();

      return empty(update);
    } catch (e) {
      customLog('BOGOS track: ERROR process data', LogType.ERROR, e);
      return false;
    }
  }

  private async applyDiscountCodes(codes: string[]) {
    try {
      const codesApplied =
        window.FGSECOMAPP.cart?.discountCodes?.map((item) => item.code) ?? [];
      const codesToApply = codes.filter(
        (code) => code && !codesApplied.includes(code),
      );

      if (!empty(codesToApply)) {
        await this.storefront.applyDiscountCodes({
          cartId: window.FGSECOMAPP.cart?.id,
          discountCodes: [...new Set([...codesToApply, ...codesApplied])],
        });
      }
    } catch (e) {
      customLog('BOGOS track: apply discount codes failed', LogType.ERROR, e);
    }
  }

  private isDonePreparing(): boolean {
    const {FGSECOMAPP} = window;
    return (FGSECOMAPP.is_done_bogos &&
      FGSECOMAPP.is_done_cart &&
      FGSECOMAPP.is_done_customer) as boolean;
  }

  public async fetchCart(cart?: Cart) {
    try {
      this.createDefault();

      window.FGSECOMAPP.is_done_cart = false;
      if (empty(cart)) {
        window.FGSECOMAPP.cartItems = [];
      } else if (this.others?.useCart) {
        this.convertData.setCartItem(cart as Cart);
        this.formatter = new Intl.NumberFormat(this.localesFormat, {
          style: 'currency',
          currency:
            this.others?.currencyCode ??
            window.FGSECOMAPP.cartItemCurrency ??
            'USD',
        });
      } else {
        await this.storefront
          .getCartInfo({
            cartId: cart?.id,
            numCartLines: 250,
            numberCollections: 250,
          })
          .then((rs) => {
            this.convertData.setCartItem(rs?.data?.cart);
            this.formatter = new Intl.NumberFormat(this.localesFormat, {
              style: 'currency',
              currency:
                this.others?.currencyCode ??
                window.FGSECOMAPP.cartItemCurrency ??
                'USD',
            });
          })
          .catch((e) => {
            customLog('BOGOS track: Cannot get cart', LogType.ERROR, e);
          });
      }
      window.FGSECOMAPP.is_done_cart = true;

      await this.runBOGOS();
    } catch (e) {
      customLog('BOGOS track: fetch cart failed', LogType.ERROR, e);
    }
  }

  public async fetchCustomer(customer?: string | Customer) {
    try {
      this.createDefault();

      window.FGSECOMAPP.is_done_customer = false;
      if (empty(customer)) {
        window.FGSECOMAPP.customer = undefined;
      } else if (this.others?.useCustomer && typeof customer === 'object') {
        this.convertData.setCustomer(customer);
      } else if (typeof customer === 'string') {
        await this.storefront
          .getCustomerInfo({
            customerAccessToken: customer,
            numberOrders: this.others?.numberOrders ?? 20,
            numberOrderLines: 250,
          })
          .then((rs) => {
            this.convertData.setCustomer(rs?.data?.customer);
          })
          .catch((e) => {
            customLog('BOGOS track: Cannot get customer', LogType.ERROR, e);
          });
      }
      window.FGSECOMAPP.is_done_customer = true;

      await this.runBOGOS();
    } catch (e) {
      customLog('BOGOS track: fetch customer failed', LogType.ERROR, e);
    }
  }

  public static renderCustomCss(appearance?: Appearance) {
    const giftSliderCss = appearance?.gift_slider?.color;
    const cartMsgCss = appearance?.promotion_message;
    const giftIconCss = appearance?.gift_icon;
    const todayOfferCss = appearance?.today_offer?.widget_color;

    let style = document.querySelector('style#bogos-customer-css');
    if (!style) {
      style = document.createElement('style');
      style.id = 'bogos-customer-css';

      document.body.appendChild(style);
    }

    style.innerHTML = `
      .freegifts-main-container .fg-section-title { 
        color: ${giftSliderCss?.gift_slider_title_color ?? '#121212'}; 
      }
      .freegifts-main-container .product-title { 
        color: ${giftSliderCss?.product_title_color ?? '#000000'}; 
      }
      .freegifts-main-container .original-price { 
        color: ${giftSliderCss?.original_price_color ?? '#121212'}; 
      }
      .freegifts-main-container .gift-price { 
        color: ${giftSliderCss?.discounted_price_color ?? '#ea5455'}; 
      }
      .freegifts-main-container .btn-add-to-cart { 
        color: ${giftSliderCss?.add_to_cart_color ?? '#FFFFFF'}; 
        background-color: ${giftSliderCss?.add_to_cart_btn_color ?? '#7367f0'}; 
      }
      #sca-gift-icon .sca-gift-icon-img { 
        width: ${giftIconCss?.product_page?.gift_icon?.size ?? 50}px; 
        max-height: ${giftIconCss?.product_page?.gift_icon?.size ?? 50}px; 
      }
      #sca-gift-thumbnail .sca-gift-image { 
        width: ${giftIconCss?.product_page?.gift_thumbnail?.size ?? 100}px; 
        max-height: ${
          giftIconCss?.product_page?.gift_thumbnail?.size ?? 100
        }px; 
      }
      .sca-gift-icon-collection-page .sca-gift-icon-collection-img { 
        width: ${giftIconCss?.collection_page?.size ?? 50}px; 
        max-height: ${giftIconCss?.collection_page?.size ?? 50}px; 
      }
      #sca-promotion-glider { 
        color: ${cartMsgCss?.text_color ?? '#ffffff'}; 
        background-color: ${cartMsgCss?.background_color ?? '#F72119'}; 
      }
      .freegifts-main-container .btn-add-to-cart svg path { 
        fill: ${giftSliderCss?.add_to_cart_color ?? '#FFFFFF'}; 
      }
      #sca-fg-today-offer-iframe .sca-fg-header {
        background-color: ${todayOfferCss?.header_background_color ?? '#FFFFFF'}
      }
      #sca-fg-today-offer-iframe .sca-fg-body {
        background-color: ${todayOfferCss?.body_background_color ?? '#FFFFFF'}
      }
      #sca-fg-today-offer-iframe .sca-fg-today-offer-title {
        color: ${todayOfferCss?.widget_title_color ?? '#5E5873'} !important;
      }
      #sca-fg-today-offer-iframe .sca-fg-today-offer-subtitle {
        color: ${todayOfferCss?.widget_subtitle_color ?? '#b9b9c3'} !important;
      }
      #sca-fg-today-offer-iframe .sca-offer-title {
        color: ${todayOfferCss?.offer_title_color ?? '#82868b'};
      }
      #sca-fg-today-offer-iframe .sca-fg-offer { 
        background-color: ${todayOfferCss?.offer_default_color ?? '#ebe9f1'}40; 
        border: 1px solid ${todayOfferCss?.offer_default_color ?? '#ebe9f1'}; 
      }
      #sca-fg-today-offer-iframe .sca-fg-offer.sca-offer-archived { 
        background-color: ${todayOfferCss?.offer_success_color ?? '#69CE82'}10;
        border: 1px solid ${todayOfferCss?.offer_success_color ?? '#69CE82'}; 
      }
      .sca-fg-icon-success-anim {
        box-shadow: inset 0 0 0 ${
          todayOfferCss?.offer_success_color ?? '#69CE82'
        };
      }
      @-webkit-keyframes animated-checkmark-fill {
        to {
          box-shadow: inset 0 0 0 30px ${
            todayOfferCss?.offer_success_color ?? '#69CE82'
          };
        }
      }
      @keyframes animated-checkmark-fill {
        to {
          box-shadow: inset 0 0 0 30px ${
            todayOfferCss?.offer_success_color ?? '#69CE82'
          };
        }
      }
      .sca-fg-icon-success-circle {
        stroke: ${todayOfferCss?.offer_success_color ?? '#69CE82'};
      }
    `;
  }

  private showGiftSlider(arrGifts: GiftProduct[]) {
    const {FGSECOMAPP} = window;
    const general = FGSECOMAPP?.appearance?.gift_slider?.general;

    if (this.others?.isPopUp) {
      const dataStorageHiddenGiftPopup =
        parseInt(localStorage.getItem(FGSECOMAPP_HIDDEN_GIFT_POPUP) ?? '') - 0;
      const disableSlider =
        FGSECOMAPP.appearance?.gift_slider?.disable_slider_checkbox;
      const timeHidden = (disableSlider?.time ?? 0) * 60 * 1000;

      const isHiddenGiftPopup =
        !isNaN(dataStorageHiddenGiftPopup) &&
        dataStorageHiddenGiftPopup + timeHidden > Date.now();

      if (isHiddenGiftPopup) {
        return;
      }
      localStorage.removeItem(FGSECOMAPP_HIDDEN_GIFT_POPUP);

      let sectionGift = document.getElementById(
        'freegifts-main-popup-container',
      );
      if (!sectionGift) {
        sectionGift = document.createElement('div');
        sectionGift.id = 'freegifts-main-popup-container';
        sectionGift.className = 'freegifts-main-container sca-modal-fg';
        sectionGift.setAttribute('data-animation', 'slideInOutTop');
        document.body.appendChild(sectionGift);
      }

      const templateSection =
        document.querySelector(DEFAULT_TEMPLATE.GIFTS_POPUP_SECTION_ID)
          ?.innerHTML ?? DEFAULT_TEMPLATE.GIFTS_POPUP_SECTION;
      sectionGift.innerHTML = templateSection
        .replaceAll(
          /{{\s*fg_slider_title\s*}}/gm,
          handleStringRegex(
            general?.gift_popup_title ?? 'Select your free gift!',
          ),
        )
        .replaceAll(
          /{{\s*sca_fg_disable_slider_section\s*}}/gm,
          handleStringRegex(`${BogosCore.HIDDEN_GIFT_POPUP()}`),
        );

      sectionGift.classList.add('sca-is-visible-fg');
    } else {
      const sectionGift = document.getElementById(
        'freegifts-main-page-container',
      );

      if (sectionGift) {
        const templateSection =
          document.querySelector(DEFAULT_TEMPLATE.GIFTS_CART_SECTION_ID)
            ?.innerHTML ?? DEFAULT_TEMPLATE.GIFTS_CART_SECTION;
        sectionGift.innerHTML = templateSection
          .replaceAll(
            /{{\s*fg_slider_title\s*}}/gm,
            handleStringRegex(
              general?.gift_popup_title ?? 'Select your free gift!',
            ),
          )
          .replaceAll(
            /{{\s*sca_fg_disable_slider_section\s*}}/gm,
            handleStringRegex(''),
          );
      }
    }

    this.renderGiftSliderView(arrGifts);

    this.renderQuerySelectorAll();
  }

  private renderVariantSelectOptions = (
    variants: GiftItem[],
    giftImg: string,
  ) => {
    const templateSection =
      document.querySelector(DEFAULT_TEMPLATE.GIFT_SELECT_SECTION_ID)
        ?.innerHTML ?? DEFAULT_TEMPLATE.GIFT_SELECT_SECTION;

    return variants
      .map((variant) =>
        templateSection
          .replaceAll(
            /{{\s*fg_variant_img\s*}}/gm,
            handleStringRegex(
              this.handleResizeGiftImage(variant.thumbnail ?? giftImg),
              true,
            ),
          )
          .replaceAll(
            /{{\s*fg_variant_id\s*}}/gm,
            handleStringRegex(variant.variant_shopify_id),
          )
          .replaceAll(
            /{{\s*fg_original_variant_id\s*}}/gm,
            handleStringRegex(variant.original_variant_shopify_id),
          )
          .replaceAll(
            /{{\s*fg_variant_price\s*}}/gm,
            handleStringRegex(this.renderGiftPrice(variant)),
          )
          .replaceAll(
            /{{\s*fg_original_variant_price\s*}}/gm,
            handleStringRegex(this.renderOriginalPrice(variant)),
          )
          .replaceAll(
            /{{\s*fg_variant_title\s*}}/gm,
            handleStringRegex(variant.variant_title),
          )
          .replaceAll(
            /{{\s*fg_attributes\s*}}/gm,
            handleStringRegex(JSON.stringify(variant.attributes ?? [])),
          ),
      )
      .join(' \n');
  };

  private renderGiftPrice = (variant: GiftItem) => {
    return this.formatter.format(
      convertMultiCurrency(variant?.price, {
        rate: this.others?.currencyRate,
        toFixed: this.others?.toFixed,
      }),
    );
  };

  private renderOriginalPrice = (variant: GiftItem) => {
    return this.formatter.format(
      convertMultiCurrency(variant?.cal_gift_price ?? 0, {
        rate: this.others?.currencyRate,
        toFixed: this.others?.toFixed,
      }),
    );
  };

  private renderOriginalProductUrl = (
    originalProductId: number,
    originalHandle: string,
  ) => {
    const {FGSECOMAPP} = window;
    return !empty(FGSECOMAPP?.productsByID?.[originalProductId])
      ? FGSECOMAPP?.productsByID?.[originalProductId]?.handle
      : originalHandle ?? '#';
  };

  private renderOriginalProductTitle = (
    originalProductId: number,
    cloneProductTitle: string,
  ) => {
    const {FGSECOMAPP} = window;
    if (!FGSECOMAPP?.appearance?.gift_slider?.general?.show_product_title) {
      return '';
    }
    return !empty(FGSECOMAPP?.productsByID?.[originalProductId])
      ? FGSECOMAPP?.productsByID?.[originalProductId].title
      : cloneProductTitle
          .replace('»', '')
          .replace(/\(\d*% off\)/, '')
          .replace('(Discount)', '') ?? '';
  };

  private handleResizeGiftImage = (url: string) => {
    try {
      const giftImgCustomSize =
        this.others?.customGiftImgSize ??
        window.FGSECOMAPP.appearance?.gift_slider?.others?.gift_img_size ??
        '&width=480&height=480';
      const objUrl = new URL(url);
      const searchParam = new URLSearchParams(giftImgCustomSize);
      searchParam.forEach((value, key) => objUrl.searchParams.set(key, value));

      return objUrl.toString();
    } catch (e) {
      return url;
    }
  };

  private renderGiftSliderView = (arrGiftShow: GiftProduct[]) => {
    const fgAppearanceGiftSlider =
      window.FGSECOMAPP?.appearance?.gift_slider?.general;
    const giftElement = document.getElementById('fg-gift-items');
    if (!giftElement) {
      return;
    }
    giftElement.innerHTML = arrGiftShow
      .map((gift) => {
        const firstVariant = gift?.variants[0] ?? {};
        const hasDefaultTitle = checkIsDefaultTitle(firstVariant.variant_title);
        const countVariants = gift.variants?.length;
        const productTitle = handleStringRegex(
          this.renderOriginalProductTitle(
            gift.original_product_shopify_id,
            gift.title,
          ),
        );
        const showByVariants =
          fgAppearanceGiftSlider?.show_gift_for_customer === 'by_variants';

        const templateGiftItemSection =
          document.querySelector(DEFAULT_TEMPLATE.GIFT_ITEM_SECTION_ID)
            ?.innerHTML ?? DEFAULT_TEMPLATE.GIFT_ITEM_SECTION;

        return templateGiftItemSection
          .replaceAll(
            /{{\s*fg_product_handle\s*}}/gm,
            `${this.others?.prefixProduct ?? '/products/'}${handleStringRegex(
              this.renderOriginalProductUrl(
                gift.original_product_shopify_id,
                gift.original_product_handle,
              ),
              true,
            )}`,
          )
          .replaceAll(
            /{{\s*fg_product_img\s*}}/gm,
            handleStringRegex(
              this.handleResizeGiftImage(gift.thumbnail ?? ''),
              true,
            ),
          )
          .replaceAll(/{{\s*fg_product_img_alt\s*}}/gm, productTitle)
          .replaceAll(/{{\s*fg_product_title\s*}}/gm, productTitle)
          .replaceAll(
            /{{\s*fg_gifts_check_show_by_variants\s*}}/gm,
            handleStringRegex(
              showByVariants && fgAppearanceGiftSlider.show_variant_title
                ? ''
                : 'sca-d-none',
            ),
          )
          .replaceAll(
            /{{\s*fg_gifts_check_show_by_products\s*}}/gm,
            !showByVariants ? '' : 'sca-d-none',
          )
          .replaceAll(
            /{{\s*fg_check_selected_variant\s*}}/gm,
            countVariants === 1
              ? `active ${hasDefaultTitle ? 'sca-d-none' : ''}`
              : '',
          )
          .replaceAll(
            /{{\s*fg_variant_title\s*}}/gm,
            handleStringRegex(
              countVariants !== 1
                ? fgAppearanceGiftSlider?.select_gift_btn ?? 'Select variant'
                : firstVariant.variant_title,
            ),
          )
          .replaceAll(
            /{{\s*fg_original_price\s*}}/gm,
            handleStringRegex(this.renderOriginalPrice(firstVariant)),
          )
          .replaceAll(
            /{{\s*fg_gift_price\s*}}/gm,
            handleStringRegex(this.renderGiftPrice(firstVariant)),
          )
          .replaceAll(
            /{{\s*sca_fg_variant_select_section\s*}}/gm,
            handleStringRegex(
              this.renderVariantSelectOptions(
                gift.variants,
                gift.thumbnail ?? '',
              ),
            ),
          )
          .replaceAll(
            /{{\s*fg_product_belongs_to_offer\s*}}/gm,
            gift.belongs_to_offer ?? '',
          )
          .replaceAll(
            /{{\s*fg_variant_id\s*}}/gm,
            handleStringRegex(
              countVariants === 1 ? firstVariant.variant_shopify_id : '',
            ),
          )
          .replaceAll(
            /{{\s*fg_add_to_cart\s*}}/gm,
            handleStringRegex(
              fgAppearanceGiftSlider?.add_to_cart_btn_title ?? 'Add to cart',
            ),
          )
          .replaceAll(
            /{{\s*fg_attributes\s*}}/gm,
            handleStringRegex(JSON.stringify(firstVariant.attributes ?? [])),
          )
          .replaceAll(
            /{{\s*fg_code\s*}}/gm,
            handleStringRegex(gift.code ?? ''),
          );
      })
      .join(' \n');

    new Glider(document.querySelector('#fg-gift-items'), {
      slidesToShow: 1,
      slidesToScroll: 1,
      draggable: false,
      dots: fgAppearanceGiftSlider?.show_pagination ? '.dots' : null,
      arrows: {
        prev: '.freegifts-main-container .glider-prev',
        next: '.freegifts-main-container .glider-next',
      },
      responsive: [
        {
          breakpoint: 1024,
          settings: {
            slidesToShow: fgAppearanceGiftSlider?.number_product_slider ?? 4,
            slidesToScroll: 1,
          },
        },
        {
          breakpoint: 768,
          settings: {
            slidesToShow: 3,
            slidesToScroll: 1,
          },
        },
        {
          breakpoint: 576,
          settings: {
            slidesToShow: 2,
            slidesToScroll: 1,
          },
        },
      ],
    });
  };

  private BAND_MARK_TEMPLATE = () => {
    const giftSliderSetting = window.FGSECOMAPP.appearance?.gift_slider;
    const hiddenBrandMark = giftSliderSetting?.others?.hidden_brand_mark;
    const brandMark =
      !empty(giftSliderSetting) &&
      hiddenBrandMark !== undefined &&
      !hiddenBrandMark;

    return brandMark
      ? `
            <div class="brand-mark" style="display: block!important;
                                            background: #D9D9D9;
                                            text-align: center;
                                            font-size: 11px;
                                            font-family: Helvetica, Arial, serif;
                                            padding: 2px;
                                            color: #5E5873;
                                            box-sizing: border-box;
                                            margin: 0 -10px;
                                            border-bottom-left-radius: 5px;
                                            border-bottom-right-radius: 5px;">
                <span> Powered by
                <a target="_blank" style="color: #5E5873;"
                    href="https://apps.shopify.com/freegifts?utm_source=brandmark&utm_medium=brandmark&utm_campaign=brandmark">
                    BOGOS: Free Gift &amp; Buy X get Y
                </a>
                </span>
            </div>
        `
      : '';
  };

  static HIDDEN_GIFT_POPUP = () => {
    const giftSliderSetting = window.FGSECOMAPP.appearance?.gift_slider;
    const disableSlider = giftSliderSetting?.disable_slider_checkbox;

    if (
      (
        document.querySelector(
          '.freegifts-main-container .slide-container #sca-hidden-gift-popup .sca-disable-checkbox',
        ) as HTMLInputElement
      )?.checked
    ) {
      localStorage.setItem(FGSECOMAPP_HIDDEN_GIFT_POPUP, `${Date.now()}`);
    }

    const templateSection =
      document.querySelector(DEFAULT_TEMPLATE.DISABLE_SLIDER_SECTION_ID)
        ?.innerHTML ?? DEFAULT_TEMPLATE.DISABLE_SLIDER_SECTION;

    return disableSlider?.enable
      ? templateSection.replaceAll(
          /{{\s*fg_text_disable_slider\s*}}/gm,
          handleStringRegex(
            disableSlider.text ?? "Don't show this offer again",
          ),
        )
      : '';
  };

  private renderQuerySelectorAll() {
    const openEls = document.querySelectorAll('[data-open]');
    const closeEls = document.querySelectorAll(
      '#freegifts-main-popup-container [data-close]',
    );
    const isVisible = 'sca-is-visible-fg';

    const allButtonAddToCart = document.querySelectorAll(
      '#fg-gift-items .btn-add-to-cart',
    );
    const length = allButtonAddToCart.length;
    for (let i = 0; i < length; i++) {
      if (empty(allButtonAddToCart[i].getAttribute('data-variant'))) {
        (allButtonAddToCart[i] as HTMLInputElement).disabled = true;
        (allButtonAddToCart[i] as HTMLInputElement).style.backgroundColor =
          '#82868b';
      }
    }

    openEls.forEach((el) => {
      el.addEventListener('click', function (this: HTMLElement) {
        const modalId = this.dataset.open ?? '';
        document.getElementById(modalId)?.classList.add(isVisible);
      });
    });

    closeEls.forEach((el) => {
      el.addEventListener('click', function (this: HTMLElement) {
        this.parentElement?.parentElement?.classList.remove(isVisible);
        BogosCore.HIDDEN_GIFT_POPUP();
      });
    });

    document.addEventListener('click', (e) => {
      if (
        e.target ==
        document.querySelector(
          '#freegifts-main-popup-container.sca-modal-fg.sca-is-visible-fg',
        )
      ) {
        document
          .querySelector(
            '#freegifts-main-popup-container.sca-modal-fg.sca-is-visible-fg',
          )
          ?.classList.remove(isVisible);
        BogosCore.HIDDEN_GIFT_POPUP();
      }
    });

    document.addEventListener('keyup', (e) => {
      // if we press the ESC
      if (
        e.key === 'Escape' &&
        document.querySelector(
          '#freegifts-main-popup-container.sca-modal-fg.sca-is-visible-fg',
        )
      ) {
        document
          .querySelector(
            '#freegifts-main-popup-container.sca-modal-fg.sca-is-visible-fg',
          )
          ?.classList.remove(isVisible);
        BogosCore.HIDDEN_GIFT_POPUP();
      }
    });

    document
      .querySelectorAll('#fg-gift-items .dropdown')
      .forEach((dropdownItem) =>
        dropdownItem.addEventListener('click', function (this: HTMLElement) {
          this.setAttribute('tabindex', '1');
          this.focus();
          this.classList.toggle('active');
          this.querySelector('.dropdown-menu')?.classList.toggle('d-block');
        }),
      );

    document
      .querySelectorAll('#fg-gift-items .dropdown')
      .forEach((dropdownItem) =>
        document.addEventListener('click', function (event) {
          const isClickInsideElement = dropdownItem.contains(
            event.target as Node,
          );
          if (!isClickInsideElement) {
            dropdownItem.classList.remove('active');
            dropdownItem
              .querySelector('.dropdown-menu')
              ?.classList.remove('d-block');
          }
          document
            .querySelectorAll('.btn-add-to-cart.sca-fg-out-stock')
            .forEach((addToCartBtn) => {
              (addToCartBtn as HTMLInputElement).disabled = true;
              (addToCartBtn as HTMLInputElement).style.backgroundColor =
                '#82868b';
            });
        }),
      );

    document
      .querySelectorAll('#fg-gift-items .dropdown > .dropdown-menu > li')
      .forEach((liItem) => {
        liItem.addEventListener('click', function (this: HTMLElement) {
          const selectedVariantID = this.getAttribute('id');
          const imgSelected = this.getAttribute('data-img');
          const price = this.getAttribute('data-price');
          const originalPrice = this.getAttribute('data-original-price');
          const originalVariantId = this.getAttribute('data-original-id');
          const attributes = this.getAttribute('data-attributes');

          const blockImg =
            this.parentElement?.parentElement?.parentElement?.parentElement;
          blockImg
            ?.querySelector('.product-item-thumbnail')
            ?.setAttribute('src', `${imgSelected}`);
          const hrefVariant = new URL(
            (
              blockImg?.querySelector('.gift-original-url') as HTMLAnchorElement
            )?.href,
          );
          hrefVariant.searchParams.set('variant', `${originalVariantId}`);
          (
            blockImg?.querySelector('.gift-original-url') as HTMLAnchorElement
          ).href = hrefVariant.toString();
          const blockBottom = this.parentElement?.parentElement?.parentElement;
          (
            blockBottom?.querySelector('.original-price del') as HTMLElement
          ).textContent = originalPrice;
          (
            blockBottom?.querySelector('.gift-price') as HTMLElement
          ).textContent = price;
          const btnAdd = blockBottom?.querySelector(
            '.btn-add-to-cart',
          ) as HTMLInputElement;

          btnAdd.setAttribute('data-variant', `${selectedVariantID}`);
          btnAdd.disabled = false;
          btnAdd.setAttribute('style', '');
          btnAdd.setAttribute('data-attributes', `${attributes}`);
          const selectedText = this.parentElement?.parentElement?.querySelector(
            '.selected-variant',
          ) as HTMLInputElement;
          selectedText.classList.add('active');
          selectedText.innerHTML = this.innerText;
        });
      });

    document
      .querySelectorAll('#fg-gift-items .btn-add-to-cart')
      .forEach((addCartBtn) =>
        addCartBtn.addEventListener('click', async (evt) => {
          const _this = evt.target as HTMLInputElement;
          const variantID = _this?.getAttribute('data-variant') ?? 0 - 0;
          const offerId = _this?.getAttribute('data-offer');
          let attributes = _this?.getAttribute('data-attributes');
          let code = _this?.getAttribute('data-code') ?? '';
          try {
            attributes = JSON.parse(attributes ?? '[]') as any;
          } catch (err) {}

          try {
            await this.addGiftToCart(variantID, 1, `${offerId}`, attributes);
            await this.applyDiscountCodes([code]);
            const documentQuerySelector = document.querySelector(
              '#freegifts-main-popup-container.sca-modal-fg.sca-is-visible-fg',
            );
            if (documentQuerySelector) {
              window.FGSECOMAPP.isDelayShowAdded = true;
              await new Promise((resolve) => setTimeout(resolve, 800));
              documentQuerySelector.classList.remove(isVisible);
            }
          } catch (err) {
            customLog(
              'BOGOS track: add gift to cart button failed',
              LogType.ERROR,
              err,
            );
          }
        }),
      );
  }

  private async addGiftToCart(
    variantID: number | string,
    quantity: number,
    offerId: string,
    attributes?: any,
  ) {
    offerId = offerId?.toString();
    const allButtonAddToCart = document.querySelectorAll(
      '#fg-gift-items .btn-add-to-cart',
    );
    allButtonAddToCart.forEach((addToCartBtn) => {
      (addToCartBtn as HTMLInputElement).disabled = true;
      const variantIDNow =
        parseInt(
          (addToCartBtn as HTMLInputElement).getAttribute('data-variant') ?? '',
        ) - 0;
      if (variantIDNow == variantID) {
        addToCartBtn.innerHTML = `
                    <svg id="sca-loader-add" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px"
                         width="20px" height="20px" viewBox="0 0 50 50" style="enable-background:new 0 0 50 50;"
                         xml:space="preserve">
                          <path fill="#FFFFFF"
                                d="M43.935,25.145c0-10.318-8.364-18.683-18.683-18.683c-10.318,0-18.683,8.365-18.683,18.683h4.068c0-8.071,6.543-14.615,14.615-14.615c8.072,0,14.615,6.543,14.615,14.615H43.935z">
                            <animateTransform attributeType="xml" attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="0.6s" repeatCount="indefinite"/>
                          </path>
                      </svg>
               `;
      }
      (addToCartBtn as HTMLInputElement).style.backgroundColor = '#82868b';
    });

    let addCartRs = false;
    try {
      BogosLocal.processDataAddGiftToCart(
        parseInt(`${variantID}`),
        quantity,
        offerId,
      );
      customLog(
        `BOGOS track: add gift from slider - {${variantID}} {${quantity}} {${offerId}}`,
      );
      const data = {
        cartId: window.FGSECOMAPP.cart?.id,
        lines: [
          {
            quantity: quantity,
            merchandiseId: getVariantShopifyId(`${variantID}`),
            attributes: Array.isArray(attributes) ? attributes : [],
          },
        ] as unknown as [CartLineInput],
      };

      const rsProcess = await this.storefront.addGiftToCart(data);

      addCartRs = true;
      if (
        empty(rsProcess) ||
        !empty(rsProcess?.data?.cartLinesAdd?.userErrors)
      ) {
        customLog(
          'BOGOS track: Something went wrong with cloned product',
          LogType.ERROR,
          [data, rsProcess?.data],
        );

        addCartRs = false;
      }
    } catch (e) {
      customLog('BOGOS track: add gift failed from slider', LogType.ERROR, e);
    }

    if (addCartRs) {
      allButtonAddToCart.forEach((addToCartBtn) => {
        (addToCartBtn as HTMLInputElement).disabled = true;
        const variantIDNow =
          parseInt(
            (addToCartBtn as HTMLInputElement).getAttribute('data-variant') ??
              '',
          ) - 0;
        if (variantIDNow == variantID) {
          addToCartBtn.innerHTML = `
                    <svg id="sca-loader-success" xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" viewBox="0 0 448 512">
                        <path fill="#FFFFFF" 
                            d="M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z"/>
                    </svg>
                    `;
        }
        (addToCartBtn as HTMLInputElement).style.backgroundColor = '';
      });

      this.renderSuccessAddGift();
      await this.reRenderCart();

      if (!this.others?.disableReloadCartUpdated) {
        window.location.reload();
      }
    }

    document.dispatchEvent(
      new CustomEvent(FG_EVENTS.GIFT_ADDED, {
        detail: {
          gift: {
            variant_id: variantID,
            quantity,
          },
          FGSECOMAPP: window.FGSECOMAPP,
        },
      }),
    );

    document.dispatchEvent(
      new CustomEvent(FG_EVENTS.GIFT_UPDATED, {
        detail: {
          gift: {
            variant_id: variantID,
            quantity,
          },
          is_from_slider: true,
          FGSECOMAPP: window.FGSECOMAPP,
        },
      }),
    );
  }

  private renderSuccessAddGift() {
    if (!this.others?.enableToastAdded) {
      return;
    }

    const removeToast = (toast: Element) => {
      toast.classList.add('hide');
      const timeoutId = parseInt(toast.getAttribute('timeoutId') ?? '');
      if (!empty(timeoutId)) clearTimeout(timeoutId);
      setTimeout(() => toast.remove(), 500);
    };

    const notifications = document.querySelector('.sca-fg-notifications');
    if (!notifications) return;

    notifications.innerHTML = '';
    const text =
      this.others?.scaTextNotifySuccess ?? 'Add gift to cart successfully!';
    const toast = document.createElement('li');
    toast.className = 'sca-fg-toast sca-fg-success';
    toast.innerHTML = `<div class="sca-fg-column">
                 <i>
                     <svg xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 512 512">
                         <style>svg{fill:#28c76f}</style>
                         <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM369 209L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z"/>
                     </svg>
                 </i>
                 <span>${text}</span>
            </div>
              
            <i id="close-fg-toast">
                  <svg xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 384 512">
                    <path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z"/>
                  </svg>
            </i>`;

    notifications.appendChild(toast);
    toast.setAttribute(
      'timeoutId',
      `${setTimeout(() => removeToast(toast), 3000)}`,
    );
    document
      .querySelector('#close-fg-toast')
      ?.addEventListener('click', () => removeToast(toast));
  }

  private renderTodayOffer = () => {
    const {FGSECOMAPP} = window;
    const fgAppearanceTodayOffer = FGSECOMAPP?.appearance?.today_offer;

    if (
      !fgAppearanceTodayOffer?.widget_info?.show_widget ||
      !FGSECOMAPP?.offers?.length
    ) {
      return;
    }

    let exists = {
      widget: true,
    };
    let todayOfferWidget = document.querySelector('#sca-fg-today-offer-widget');
    let todayOfferSection = document.querySelector(
      '#sca-fg-today-offer-iframe',
    );

    // if (todayOfferSection && todayOfferWidget) {
    //   this.handleCheckedTodayOffer();
    //   return;
    // }

    if (!todayOfferWidget) {
      exists.widget = false;
      todayOfferWidget = document.createElement('button');
      todayOfferWidget.id = 'sca-fg-today-offer-widget';
      document.body.appendChild(todayOfferWidget);
    }
    if (!todayOfferSection) {
      todayOfferSection = document.createElement('div');
      todayOfferSection.id = 'sca-fg-today-offer-iframe';
      document.body.appendChild(todayOfferSection);
    }

    const todayOfferTemplate =
      document.querySelector(DEFAULT_TEMPLATE.TODAY_OFFER_SECTION_ID)
        ?.innerHTML ?? DEFAULT_TEMPLATE.TODAY_OFFER_SECTION;
    const todayOfferItemTemplate =
      document.querySelector(DEFAULT_TEMPLATE.TODAY_OFFER_ITEM_SECTION_ID)
        ?.innerHTML ?? DEFAULT_TEMPLATE.TODAY_OFFER_ITEM_SECTION;
    const todayOfferWidgetTemplate =
      document.querySelector(DEFAULT_TEMPLATE.TODAY_OFFER_WIDGET_ID)
        ?.innerHTML ?? DEFAULT_TEMPLATE.TODAY_OFFER_WIDGET;

    const uniqueOffer: FGObject = {};
    FGSECOMAPP.offers.forEach((offer) => {
      uniqueOffer[offer.offer_root] = offer;
    });

    const todayOffersFilter = Object.values(uniqueOffer);

    todayOffersFilter.sort((a, b) => {
      return (
        new Date(a.start_time).valueOf() - new Date(b.start_time).valueOf()
      );
    });

    let icon = fgAppearanceTodayOffer?.shopify_widget_icon_path ?? '';
    icon = Object.keys(TodayOfferImgs).includes(icon)
      ? TodayOfferImgs[icon]
      : icon;
    todayOfferWidget.innerHTML = todayOfferWidgetTemplate
      .replaceAll(
        /{{\s*sca_fg_today_offer_widget\s*}}/gm,
        handleStringRegex(TodayOfferImgs[icon] ?? icon),
      )
      .replaceAll(
        /{{\s*sca-fg-title-icon-widget-content\s*}}/gm,
        handleStringRegex(
          fgAppearanceTodayOffer.widget_info?.icon_widget_title ??
            'Today offer',
        ),
      );

    if (
      fgAppearanceTodayOffer?.widget_info?.widget_icon_style ===
      TodayOfferType.ICON_AND_TITLE
    ) {
      todayOfferWidget.classList.add('sca-fg-today-offer-widget-with-title');

      const countOffers = document.querySelector(
        '#sca-fg-today-offer-widget .sca-fg-count-offers',
      ) as HTMLElement;
      countOffers && (countOffers.style.right = '-5px');
    }
    if (
      fgAppearanceTodayOffer?.widget_info?.widget_icon_style ===
        TodayOfferType.ICON ||
      !fgAppearanceTodayOffer?.widget_info?.widget_icon_style
    ) {
      todayOfferWidget.classList.remove('sca-fg-today-offer-widget-with-title');
      document
        .querySelector('#sca-fg-today-offer-widget .sca-fg-title-icon-widget')
        ?.classList?.add('sca-hide');
    }

    if (fgAppearanceTodayOffer?.widget_info.widget_position === 'bottom_left') {
      todayOfferWidget.classList.add('sca-today-offer-widget-left');
      todayOfferSection.classList.add('sca-today-offer-left');
    }
    if (
      fgAppearanceTodayOffer?.widget_info.widget_position === 'bottom_right'
    ) {
      todayOfferWidget.classList.add('sca-today-offer-widget-right');
      todayOfferSection.classList.add('sca-today-offer-right');
    }

    todayOfferSection.innerHTML = todayOfferTemplate
      .replaceAll(
        /{{\s*sca_fg_today_offer_title\s*}}/gm,
        handleStringRegex(
          fgAppearanceTodayOffer.widget_info.widget_title ?? 'TODAY OFFER',
        ),
      )
      .replaceAll(
        /{{\s*sca_fg_today_offer_subtitle\s*}}/gm,
        handleStringRegex(
          fgAppearanceTodayOffer.widget_info.widget_subtitle ??
            'Claim these exclusive offers today',
        ),
      );

    (
      document.querySelector(
        '#sca-fg-today-offer-iframe .sca-fg-body .sca-fg-offers',
      ) as HTMLElement
    ).innerHTML = todayOffersFilter
      .map((offer) =>
        todayOfferItemTemplate
          .replaceAll(
            /{{\s*sca_fg_offer_id\s*}}/gm,
            handleStringRegex(offer.offer_root),
          )
          .replaceAll(
            /{{\s*sca_fg_offer_title\s*}}/gm,
            handleStringRegex(offer.offer_name),
          )
          .replaceAll(
            /{{\s*sca_fg_offer_title_tooltip\s*}}/gm,
            handleStringRegex(offer.offer_name),
          )
          .replaceAll(
            /{{\s*sca_fg_offer_img\s*}}/gm,
            handleStringRegex(offer.gift_products[0].thumbnail, true),
          ),
      )
      .join('\n');

    (
      document.querySelector(
        '#sca-fg-today-offer-widget .sca-fg-count-offers',
      ) as HTMLElement
    ).innerHTML = todayOffersFilter.length.toString();

    const toggleTodayOffer = () => {
      const todayOffer = document.querySelector('#sca-fg-today-offer-iframe');
      todayOffer?.classList.toggle('sca-show');
      const todayOfferElements = document.querySelectorAll(
        '.sca-fg-icon-success',
      );
      todayOfferElements.forEach((element) => {
        element.classList.toggle('sca-hide');
      });
    };

    document
      .querySelector('.sca-fg-close-today-offer')
      ?.addEventListener('click', toggleTodayOffer);

    !exists.widget &&
      document
        .querySelector('#sca-fg-today-offer-widget')
        ?.addEventListener('click', toggleTodayOffer);

    this.handleCheckedTodayOffer();

    // Function to create a tooltip element
    const createTooltip = (title: string, x: number, y: number) => {
      const tooltip = document.createElement('p');
      tooltip.className = 'sca-fg-tooltip';
      tooltip.textContent = title;
      document.body.appendChild(tooltip);
      tooltip.style.top = y + 'px';
      tooltip.style.left = x + 'px';
      tooltip.style.display = 'block';
    };

    // Function to remove the tooltip element
    const removeTooltip = () => {
      const tooltip = document.querySelector('.sca-fg-tooltip');
      if (tooltip) {
        tooltip.parentNode?.removeChild(tooltip);
      }
    };

    // Function to handle mousemove event
    const moveTooltip = (e: Event) => {
      const tooltip = document.querySelector('.sca-fg-tooltip');
      if (tooltip) {
        (tooltip as HTMLElement).style.top = (e as MouseEvent).pageY + 'px';
        (tooltip as HTMLElement).style.left =
          (e as MouseEvent).pageX + 5 + 'px';
      }
    };

    const masterTooltips = document.querySelectorAll('.sca-offer-title');

    masterTooltips.forEach(function (element) {
      element.addEventListener('mouseenter', function (e) {
        const title = element.getAttribute('sca-fg-today-offer-title-tooltip');
        createTooltip(
          title ?? '',
          (e as MouseEvent).pageX + 5,
          (e as MouseEvent).pageY + 5,
        );
      });
      element.addEventListener('mouseleave', function () {
        removeTooltip();
      });
      element.addEventListener('mousemove', moveTooltip);
    });
  };

  private handleCheckedTodayOffer = () => {
    const idsArr = [
      ...new Set(
        window.FGSECOMAPP.offers
          ?.filter((offer) => offer.isReachConditions)
          .map((item) => item.offer_root),
      ),
    ];

    const listOffers = document.querySelectorAll(
      '#sca-fg-today-offer-iframe .sca-fg-body .sca-fg-offers .sca-fg-offer',
    );
    listOffers.forEach((offerElement) => {
      if (
        idsArr.includes(offerElement?.getAttribute('data-fg-offer-id') ?? '')
      ) {
        offerElement.classList.add('sca-offer-archived');
      } else {
        offerElement.classList.remove('sca-offer-archived');
      }
    });
  };

  public bogosCheckCartValid = async ({
    cart,
    reloadIfInvalid = true,
    callback,
  }: BogosCheckCartValidParams): Promise<boolean> => {
    try {
      const {FGSECOMAPP} = window;

      if (empty(cart)) {
        cart = (
          await this.storefront.getCartInfo({
            cartId: FGSECOMAPP.cart?.id,
            numCartLines: 250,
            numberCollections: 250,
          })
        )?.data?.cart;
      }

      this.convertData?.setCartItem(cart as Cart);

      const valid = await this.runBOGOS();

      if (reloadIfInvalid && !valid) {
        setTimeout(() => {
          window.location.reload();
        }, 500);
      }

      if (!reloadIfInvalid && typeof callback === 'function') {
        callback(valid);
      }

      return valid;
    } catch (e) {
      return false;
    }
  };
}
