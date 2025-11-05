/* eslint-disable no-var */
import * as LZString from 'lz-string';

import {API_GET_LOCATION} from '../constants/api';
import {FG_COOKIES, FG_LINKS, SCA_ARRAY_OFFER_ADDED} from '../constants/state';
import {GiftIconImgs} from '../constants/template';
import {
  ArrOfferAdded,
  CalGiftDiscountType,
  CartItem,
  ConditionRelationship,
  FGObject,
  FGSECOMAPPType,
  GiftPrice,
  GiftProduct,
  InEx,
  LogType,
  Offer,
  OfferCondition,
  OfferHasGifts,
  ProductCondition,
  ProductNarrowType,
  Setting,
  SubCondition,
} from '../types/bogos';
import {
  bogosCheckGift,
  convertMultiCurrency,
  customLog,
  empty,
  getIntShopifyId,
} from '../utils';
import StorefrontApi from './storefront.api';
import BogosAPI from './bogos.api';
import ConvertData from './convert.data';

export default class BogosLocal {
  private FGSECOMAPP!: FGSECOMAPPType;

  constructor(private bogosAPI: BogosAPI, private storefront: StorefrontApi) {}

  public async prepareBOGOS(FGSECOMAPP: FGSECOMAPPType) {
    customLog('BOGOS track: prepare API');
    this.FGSECOMAPP = FGSECOMAPP;

    this.getFGCodes();
    await this.getCustomerLocation();
    await this.getProductsSyncQuantity();
  }

  public static processDataAddGiftToCart(
    variantID: number,
    quantity: number,
    offerId: string,
  ) {
    try {
      const currentOfferAdded = window.FGSECOMAPP?.arrOfferAdded?.find(
        (offerAdd) =>
          offerId === offerAdd.belongs_to_offer?.toString() &&
          variantID === offerAdd.variant_id,
      );
      if (currentOfferAdded) {
        currentOfferAdded.quantity += quantity;
      } else {
        window.FGSECOMAPP?.arrOfferAdded?.unshift({
          variant_id: variantID,
          belongs_to_offer: offerId,
          quantity: quantity,
        });
      }

      localStorage.setItem(
        'sca_offers_added',
        LZString.compressToBase64(
          JSON.stringify(window.FGSECOMAPP.arrOfferAdded),
        ),
      );

      return true;
    } catch (e) {
      return false;
    }
  }

  private setCookie(e: string, t: string, o?: any, n?: any, r?: string) {
    const i = new Date();
    i.setTime(i.getTime() + 24 * o * 36e5 + 60 * n * 1e3);
    const f = 'expires=' + i.toUTCString();
    document.cookie = e + '=' + t + ';' + f + (r ? ';path=' + r : ';path=/');
  }

  private getCookie(e: string): string[] {
    try {
      for (
        let t = e + '=', o = document.cookie.split(';'), n = 0;
        n < o.length;
        n++
      ) {
        for (var r = o[n]; ' ' == r.charAt(0); ) r = r.substring(1);
        if (0 == r.indexOf(t))
          return JSON.parse(r.substring(t.length, r.length)) as string[];
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  private getFGCodes() {
    try {
      this.FGSECOMAPP.fg_codes = [
        ...new Set([
          ...new URLSearchParams(window.location.search).getAll(FG_LINKS),
          ...this.getCookie(FG_COOKIES),
        ]),
      ];

      this.setCookie(FG_COOKIES, JSON.stringify(this.FGSECOMAPP.fg_codes));
    } catch (e) {
      customLog('Bogos track: get cookies failed', LogType.ERROR, e);
    }
  }

  private getCustomerLocation = async () => {
    try {
      if (!empty(this.FGSECOMAPP.customerLocation)) {
        return;
      }

      const response = await fetch(API_GET_LOCATION);
      const jsonData = (await response.json()) as {
        ip: string;
        country_code: string;
      };
      this.FGSECOMAPP.customerLocation = jsonData?.country_code;
    } catch (error) {
      customLog(
        'Bogos track: Failed to get customer location',
        LogType.ERROR,
        error,
      );
    }
  };

  private async getProductsSyncQuantity() {
    try {
      if (this.FGSECOMAPP.productsSyncQuantity) return;
      const response = await this.bogosAPI.getInfoSyncQty();
      this.FGSECOMAPP.productsSyncQuantity = true;
      const variantsIds = response
        ?.map((product: any) => product.variants)
        .flat();

      if (empty(variantsIds)) {
        return;
      }
      const variants = (await this.storefront.getVariantsInfo(variantsIds))?.data?.nodes ?? [];
      const productObj = variants.reduce((acc: any, variant: any) => {
        const product_id = getIntShopifyId(variant.product?.id);
        const variant_id = getIntShopifyId(variant.id);

        acc[product_id] = acc[product_id] || {
          ...variant.product,
          id: product_id,
          variants: [],
          variants_quantity: {},
        };
        acc[product_id].variants_quantity[variant_id] = variant.availableForSale
          ? 1
          : 0;
        acc[product_id].variants.push({
          ...variant,
          id: variant_id,
        });
        return acc;
      }, {});

      this.FGSECOMAPP.productsByID = {
        ...this.FGSECOMAPP.productsByID,
        ...productObj,
      };
    } catch (error) {
      customLog(
        'Bogos track: Failed to get products sync quantity',
        LogType.ERROR,
        error,
      );
    }
  }
}
