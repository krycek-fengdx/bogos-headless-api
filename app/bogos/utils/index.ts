import * as LZString from 'lz-string';

import {PREFIX_HANDLE_GIFT, TAG_FREEGIFT} from '../constants/template';
import BogosAPI from '../services/bogos.api';
import BogosCore from '../services/bogos.core';
import BogosLocal from '../services/bogos.local';
import {
  Appearance,
  BOGOSCartMessageParams,
  BogosCheckCartValidParams,
  BogosCheckProductHasGiftsParams,
  GiftProduct,
  LogType,
  ProductCondition,
  ProductNarrowType,
  ProductsInPage,
} from '../types/bogos';
import {BogosCredential, StorefrontApiParams} from '../types/shopify';

export type ProductObject = {
  variant_id?: number;
  handle?: string;
  tags?: string[];
};

export const empty = (data: any) => {
  if (data === 0) {
    return true;
  }
  if (typeof data == 'number' || typeof data == 'boolean') {
    return false;
  }
  if (typeof data == 'undefined' || data === null) {
    return true;
  }
  if (typeof data.length != 'undefined') {
    return data.length === 0;
  }
  let count = 0;
  for (let i in data) {
    if (data.hasOwnProperty(i)) {
      count++;
    }
  }

  return count === 0;
};

export const handleStringRegex = (
  str: string | number,
  isURL: boolean = false,
) => {
  return `${str}`.replaceAll(/\$/g, isURL ? '$$$$' : '&#36;');
};

export const getVariantId = (id: string) => {
  return parseInt(id.replace('gid://shopify/ProductVariant/', ''));
};

export const getProductId = (id: string) => {
  return parseInt(id.replace('gid://shopify/Product/', ''));
};

export const getCollectionId = (id: string) => {
  return parseInt(id.replace('gid://shopify/Collection/', ''));
};

export const getVariantShopifyId = (id: string) => {
  return `gid://shopify/ProductVariant/${id}`;
};

export const getIntShopifyId = (id: any) => {
  return parseInt(`${id}`.split('/').pop() ?? '');
};

export const checkIsDefaultTitle = (title: string) => {
  return title === 'Default Title';
};

export const convertMultiCurrency = (
  money: number,
  other?: {rate?: number; toFixed?: number; isOffer?: boolean},
) => {
  const othersConfig =
    typeof window !== 'undefined' && window.FGSECOMAPP?.others;
  let rate = other?.rate ?? (othersConfig && othersConfig?.currencyRate) ?? 1;
  if (other?.isOffer) {
    rate = othersConfig && othersConfig.useRateForOffer ? rate : 1;
  }
  rate = rate ? rate : 1;
  const toFixed = other?.toFixed ?? (othersConfig && othersConfig.toFixed) ?? 2;

  money = parseFloat(`${money ?? 0}`);
  return parseFloat(
    (rate === 1 ? money : money * rate).toFixed(toFixed ? toFixed : 0),
  );
};

export const bogosCheckGift = (item: string | ProductObject) => {
  const handleProductIncludes = PREFIX_HANDLE_GIFT;
  return (
    !empty(item) &&
    ((typeof item === 'object' &&
      (item.handle?.includes(handleProductIncludes) ||
        item.tags?.includes(TAG_FREEGIFT) ||
        (typeof window !== 'undefined' &&
          typeof window?.FGSECOMAPP !== 'undefined' &&
          window?.FGSECOMAPP?.gifts_id?.includes(item.variant_id ?? 0)))) ||
      (typeof item === 'string' && item.includes(handleProductIncludes)))
  );
};

export const bogosProcessAddGift = (
  variantID: number | string,
  quantity: number,
  offerId: string,
) => {
  const variant_id = getVariantId(`${variantID}`);
  BogosLocal.processDataAddGiftToCart(variant_id, quantity, offerId);
};

export const bogosCheckCartValid = async (
  params: BogosCheckCartValidParams,
): Promise<boolean> => {
  try {
    const propertiesBogos = JSON.parse(
      LZString.decompressFromBase64(window.FGSECOMAPP.propertiesBogos ?? ''),
    ) as any;

    const bogosCore = new BogosCore(
      propertiesBogos?.credential as BogosCredential,
      propertiesBogos?.params as StorefrontApiParams,
      propertiesBogos?.others,
    );

    return await bogosCore.bogosCheckCartValid(params);
  } catch (e) {
    customLog('Bogos track: bogosCheckCartValid failed', LogType.ERROR, e);
    return false;
  }
};

export const bogosCheckProductHasGiftsOld = ({
  product,
  selectedVariant,
  enableForAllCondition = false,
}: BogosCheckProductHasGiftsParams): GiftProduct[] => {
  try {
    if (
      typeof window === 'undefined' ||
      typeof window?.FGSECOMAPP === 'undefined' ||
      typeof window?.FGSECOMAPP?.offers === 'undefined'
    ) {
      return [];
    }

    let gifts: GiftProduct[] = [];
    const variantsHasGift: {[key: string]: GiftProduct[]} = {};

    const {FGSECOMAPP} = window;
    window.FGSECOMAPP.others = {
      ...FGSECOMAPP.others,
      enableForAllCondition,
    };
    const product_id = getProductId(`${product.id}`);
    const productExists = FGSECOMAPP.productsInPage?.[product.handle];
    const validProductExists = !empty(productExists);
    const isHasVariant = !empty(product.variants);
    const validSelectedVariant = !empty(selectedVariant);
    const idSelectedVariant = getVariantId(`${selectedVariant?.id}`);

    if (
      validProductExists &&
      validSelectedVariant &&
      productExists?.variants_has_gift?.hasOwnProperty(idSelectedVariant)
    ) {
      return productExists?.variants_has_gift?.[idSelectedVariant];
    } else if (validProductExists && !validSelectedVariant) {
      return productExists?.gifts_will_receive ?? [];
    }

    const mergeVariants = (
      gifts: GiftProduct[],
      giftProducts: GiftProduct[],
      offer_id: string,
    ) => {
      giftProducts?.forEach((giftProduct) => {
        const root = gifts.find(
          (gift) =>
            gift.original_product_shopify_id ===
            giftProduct.original_product_shopify_id,
        );

        if (empty(root)) {
          gifts.push({
            ...giftProduct,
            belongs_to_offer: offer_id,
          });
          return;
        }

        const variantsId = giftProduct.variants.map(
          (variant) => variant.original_variant_shopify_id,
        );
        (root as GiftProduct).variants =
          root?.variants?.filter(
            (item) => !variantsId.includes(item.original_variant_shopify_id),
          ) ?? [];

        (root as GiftProduct).variants = [
          ...(root as GiftProduct).variants,
          ...giftProduct.variants,
        ];
      });

      return gifts;
    };

    const settingComparePriceGiftWithProduct =
      FGSECOMAPP.settings?.compare_gift_price_with_product;
    FGSECOMAPP.offers?.forEach((offer) => {
      const offerConditions = offer.offer_conditions;
      const firstCondition = offerConditions[0];
      const isSpecificCondition =
        offerConditions.length === 1 &&
        firstCondition.unit === 'number_of_products' &&
        typeof firstCondition.is_multiply === 'boolean';

      const canShowGift =
        isSpecificCondition ||
        (enableForAllCondition && !empty(firstCondition.product_narrow));

      if (!canShowGift) {
        return;
      }

      let variantsGifts = product.variants;
      const productNarrow = firstCondition.product_narrow;
      const validArr = productNarrow?.map((narrowCondition) => {
        switch (narrowCondition.type) {
          case ProductNarrowType.VARIANT:
            const productCondition = narrowCondition.value?.[
              product_id
            ] as ProductCondition;
            const variantsId = productCondition?.variant?.map(
              (variant) => variant.id,
            );
            variantsGifts = product.variants?.filter((variant) =>
              variantsId?.includes(getVariantId(`${variant.id}`)),
            );

            return (
              (!isHasVariant && !empty(productCondition)) ||
              !empty(variantsGifts)
            );
          case ProductNarrowType.TYPE:
            return Object.keys(narrowCondition.value).includes(
              product.product_type ?? '',
            );
          case ProductNarrowType.VENDOR:
            return Object.keys(narrowCondition.value).includes(
              product.vendor ?? '',
            );
          case ProductNarrowType.COLLECTION: {
            const narrowCollectionIds = Object.keys(narrowCondition.value);
            const productCollectionIds = product.collections?.map(
              (collection) => collection.id + '',
            );
            const filteredCollectionIds = productCollectionIds?.filter(
              (productCondition) =>
                narrowCollectionIds.includes(productCondition),
            );
            return !empty(filteredCollectionIds);
          }
          default:
            return false;
        }
      });

      const valid = !empty(validArr) && !validArr.includes(false);

      if (!valid) {
        return;
      }

      let giftProducts = JSON.parse(
        JSON.stringify(offer.gift_products),
      ) as GiftProduct[];

      // Exclude added original product
      if (FGSECOMAPP.settings?.not_show_gift_if_already_on_cart) {
        giftProducts = giftProducts.filter(
          (giftProduct) =>
            giftProduct.original_product_shopify_id !== product_id,
        );
      }

      // compare price
      if (settingComparePriceGiftWithProduct) {
        giftProducts = giftProducts.filter((giftProduct) => {
          return giftProduct.variants.some(
            (variant) =>
              (variant?.compare_gift_price ?? 0) <=
              (product.price_max as number) - 0,
          );
        });

        if (empty(giftProducts)) return;
      }

      // merge gift variants
      gifts = mergeVariants(gifts, giftProducts, offer.offer_root);

      variantsGifts?.forEach((variant) => {
        let giftsTmp = JSON.parse(
          JSON.stringify(giftProducts),
        ) as GiftProduct[];
        const variantID = getVariantId(`${variant.id}`);

        giftsTmp = empty(variantsHasGift[variantID])
          ? giftsTmp
          : mergeVariants(
              variantsHasGift[variantID],
              giftProducts,
              offer.offer_root,
            );

        variantsHasGift[variantID] =
          giftsTmp.filter((giftProduct) => {
            let gifts = giftProduct.variants;
            if (settingComparePriceGiftWithProduct) {
              gifts = gifts.filter(
                (gift) =>
                  (gift?.compare_gift_price ?? 0) <=
                  (variant.price as number) - 0,
              );
            }

            return !empty(gifts);
          }) ?? [];
      });
    });

    if (empty(FGSECOMAPP.productsInPage)) {
      FGSECOMAPP.productsInPage = {};
    }

    (FGSECOMAPP.productsInPage as ProductsInPage)[product.handle] = {
      variants_has_gift: {
        ...variantsHasGift,
      },
      gifts_will_receive: gifts,
      info: product,
      enableForAllCondition,
    };

    return !empty(selectedVariant)
      ? variantsHasGift[getVariantId(`${selectedVariant?.id}`)]
      : gifts;
  } catch (e) {
    customLog(
      'Bogos track: bogosCheckProductHasGifts failed',
      LogType.ERROR,
      e,
    );
    return [];
  }
};

export const bogosCheckProductHasGifts = async ({
  product,
  selectedVariant,
  enableForAllCondition = false,
}: BogosCheckProductHasGiftsParams): Promise<GiftProduct[]> => {
  try {
    if (
      typeof window === 'undefined' ||
      typeof window?.FGSECOMAPP === 'undefined' ||
      typeof window?.FGSECOMAPP?.offers === 'undefined'
    ) {
      return [];
    }
    const {FGSECOMAPP} = window;
    window.FGSECOMAPP.others = {
      ...FGSECOMAPP.others,
      enableForAllCondition,
    };
    const productExists = FGSECOMAPP.productsInPage?.[product.handle];
    const validProductExists = !empty(productExists);
    const validSelectedVariant = !empty(selectedVariant);
    const idSelectedVariant = selectedVariant?.id ?? '';

    if (
      validProductExists &&
      validSelectedVariant &&
      productExists?.variants_has_gift?.hasOwnProperty(idSelectedVariant)
    ) {
      return productExists?.variants_has_gift?.[idSelectedVariant];
    } else if (validProductExists && !validSelectedVariant) {
      return productExists?.gifts_will_receive ?? [];
    }

    const bogosAPI = FGSECOMAPP.bogosAPI ?? new BogosAPI();
    const rs = await bogosAPI.productsHasGift([product]);
    const data = rs?.data?.[0] ?? {};

    if (empty(FGSECOMAPP.productsInPage)) {
      FGSECOMAPP.productsInPage = {};
    }
    if (empty(FGSECOMAPP.appearance)) {
      FGSECOMAPP.appearance = {} as Appearance;
    }
    FGSECOMAPP.giftIcon = rs?.icon;

    FGSECOMAPP.appearance &&
      (FGSECOMAPP.appearance.gift_icon = {
        ...rs?.customize,
        shopify_gift_icon_path: rs?.icon,
      });
    BogosCore.renderCustomCss(FGSECOMAPP.appearance);

    (FGSECOMAPP.productsInPage as ProductsInPage)[product.handle] = {
      variants_has_gift: {
        ...(data?.variants_has_gift ?? {}),
      },
      gifts_will_receive: data?.gifts_will_receive ?? [],
      info: product,
      enableForAllCondition,
    };

    return !empty(selectedVariant)
      ? data?.variants_has_gift?.[idSelectedVariant]
      : data?.gifts_will_receive ?? [];
  } catch (e) {
    customLog(
      'Bogos track: bogosCheckProductHasGifts failed',
      LogType.ERROR,
      e,
    );
    return [];
  }
};

export const renderOriginalProductTitle = (cloneProductTitle: string) => {
  return (
    cloneProductTitle
      .replace('»', '')
      .replace(/\(\d*% off\)/, '')
      .replace('(Discount)', '') ?? ''
  );
};

export const bogosCheckCartMessage = ({
  toFixed,
}: BOGOSCartMessageParams): string[] => {
  if (
    typeof window === 'undefined' ||
    typeof window?.FGSECOMAPP === 'undefined' ||
    typeof window?.FGSECOMAPP?.offers === 'undefined'
  ) {
    return [];
  }

  const {FGSECOMAPP} = window;
  const {maxOfferPriority, offers} = FGSECOMAPP;

  const promotionMsgOffers: string[] = [];
  offers?.forEach((offer) => {
    if (
      offer.isReachConditions ||
      empty(offer.promotion_message) ||
      (!empty(maxOfferPriority) &&
        !offer.isReachConditions &&
        offer.priority > (maxOfferPriority ?? 0)) || // remove offer lower priority
      (empty(
        (offer.count_down_value ?? 0) + (offer.count_down_quantity ?? 0),
      ) &&
        /({{sca_min_total}})|({{sca_min_quantity}})/gm.test(
          offer.promotion_message ?? '',
        ))
      // remove offer has other settings not only with main condition (eg: min-max,...)
    ) {
      return;
    }

    promotionMsgOffers.push(
      (offer.promotion_message ?? '')
        .replaceAll(
          '{{sca_min_total}}',
          `${offer.count_down_value?.toFixed(toFixed ?? 2)}`,
        )
        .replaceAll('{{sca_min_quantity}}', `${offer.count_down_quantity}`),
    );
  });

  return promotionMsgOffers;
};

export const customLog = (message?: any, type: string = 'log', data?: any) => {
  try {
    const othersConfig =
      typeof window !== 'undefined' && window.FGSECOMAPP?.others;
    if (othersConfig && (othersConfig?.debug ?? true)) {
      switch (type) {
        case 'log':
          console.log(message, data);
          break;
        case 'error':
          console.error(message, data);
          break;
        case 'debug':
          console.debug(message, data);
          break;
        case 'info':
          console.info(message, data);
          break;

        default:
          console.log(message, data);
          break;
      }
    }
  } catch (err) {}
};
