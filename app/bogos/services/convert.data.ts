import {
  Cart,
  CartLine,
  Collection,
  ComponentizableCartLine,
  Customer,
} from '@shopify/hydrogen/storefront-api-types';

import {CartItem, FGObject, LogType} from '../types/bogos';
import {
  customLog,
  empty,
  getCollectionId,
  getProductId,
  getVariantId,
} from '../utils';

export default class ConvertData {
  constructor() {}

  public setCartItem(cart: Cart) {
    if (!window.FGSECOMAPP || empty(cart)) {
      window.FGSECOMAPP = {};
    }

    window.FGSECOMAPP.cart = cart;
    window.FGSECOMAPP.cartCurrency = cart?.cost?.totalAmount?.currencyCode;

    window.FGSECOMAPP.cartItems = cart.lines.nodes.map(
      (item: CartLine | ComponentizableCartLine) => {
        const {merchandise} = item;
        const {product} = merchandise;
        window.FGSECOMAPP.cartItemCurrency = merchandise.price.currencyCode;
        return {
          id: item.id,
          quantity: item.quantity,
          variant_id: getVariantId(merchandise.id),
          product_id: getProductId(product.id),
          product_title: product.title,
          price: parseInt(merchandise.price.amount),
          compare_at_price: merchandise.compareAtPrice?.amount,
          currency: merchandise.price.currencyCode,
          title: merchandise.title,
          handle: product.handle,
          vendor: product.vendor,
          product_type: product.productType,
          tags: product.tags,
          collections: product.collections.nodes.map((collect: Collection) => {
            return {
              id: getCollectionId(collect.id),
              title: collect.title,
            };
          }),
          selling_plan_allocation:
            !empty(item.sellingPlanAllocation) &&
            !empty(item.sellingPlanAllocation?.sellingPlan)
              ? {
                  selling_plan: {
                    id: item.sellingPlanAllocation?.sellingPlan?.id ?? '',
                  },
                }
              : undefined,
          properties: item.attributes ?? [],
        } as CartItem;
      },
    );
  }

  public setCustomer(customer: Customer) {
    if (!window.FGSECOMAPP || empty(customer)) {
      window.FGSECOMAPP = {};
    }

    window.FGSECOMAPP.customerRoot = customer;

    const orders = customer.orders?.nodes?.filter((order) =>
      ['PAID', 'PARTIALLY_PAID'].includes(order.financialStatus ?? ''),
    );
    const freegifts: any[] = [];
    const customOrders =
      orders.map((order) => {
        const items: never[] = [];
        order.lineItems.nodes.forEach((lineItem) => {
          const {variant} = lineItem;
          const product = variant?.product;

          const item = {
            quantity: lineItem.quantity,
            title: lineItem.title,
            price: lineItem.discountedTotalPrice.amount,
            variant: {
              ...variant,
              price: variant?.price?.amount,
            },
            discount_allocations: [],
          };

          if (
            product?.tags?.includes('freegifts') ||
            product?.handle?.includes('-sca_clone_freegift') ||
            product?.title.includes('% off') ||
            product?.title?.includes('(Discount)')
          ) {
            !empty(variant?.id) &&
              freegifts.push(getVariantId(variant?.id ?? ''));
          }

          lineItem.discountAllocations.filter((discount) => {
            let title = '';
            const {discountApplication} = discount;
            switch (discountApplication.__typename) {
              case 'DiscountCodeApplication':
                title = discountApplication.code;
                break;
              case 'AutomaticDiscountApplication':
              case 'ManualDiscountApplication':
              case 'ScriptDiscountApplication':
                title = discountApplication.title;
                break;
              default:
                break;
            }

            if (title == 'FreeGift') {
              !empty(variant?.id) &&
                freegifts.push(
                  `${getVariantId(variant?.id ?? '')}_${parseFloat(
                    discount.allocatedAmount.amount,
                  )}`,
                );

              item.discount_allocations.push({
                amount: discount.allocatedAmount.amount,
                title,
                code: title,
              } as never);
            }
          });
        });

        return {
          created_at: Date.parse(order.processedAt),
          financial_status: order.financialStatus?.toLowerCase() ?? '',
          fulfillment_status: order.fulfillmentStatus?.toLowerCase() ?? '',
          id: order.id,
          total_price: parseFloat(
            order.totalPrice?.amount ?? order.originalTotalPrice?.amount ?? '',
          ),
          items,
        };
      }) ?? [];
    window.FGSECOMAPP.customer = {
      id: customer.id,
      email: customer.email ?? undefined,
      first_name: customer.firstName,
      last_name: customer.lastName,
      full_name: customer.displayName,
      tags: customer.tags,
      orders_count: parseInt(customer.numberOfOrders),
      orders: customOrders,
      orders_history: customOrders,
      last_total: customOrders[0]?.total_price,
      last_order: customOrders[0]?.created_at,
      total_spent: customOrders.reduce(
        (prev, next) => prev + next.total_price,
        0,
      ),
      freegifts,
    };
  }

  public convertDataBogos(data: FGObject) {
    const {popup, gifts_change, cart_message, today_offers} = data;
    const rs = {
      gifts: {
        popup: [],
        add: [],
        update: [],
      },
      appearance: {
        gift_slider: {},
        promotion_message: {},
        today_offer: {},
      },
      cart_message: [],
      offers: [],
      codes: [],
    };

    try {
      rs.gifts = {
        popup: popup?.data?.map((item: any) => {
          return {
            ...item,
            original_product_handle: item.handle,
            product_shopify_id: item.id,
            variants: item.variants?.map((variant: any) => {
              return {
                ...variant,
                belongs_to_offer: item.belongs_to_offer,
                cal_gift_price: variant.original_price,
                variant_title: variant.title,
                variant_shopify_id: variant.id,
                product_shopify_id: item.id,
                attributes: Object.entries(variant.properties ?? {}).map(
                  ([key, value]) => ({
                    key,
                    value,
                  }),
                ),
              };
            }),
          };
        }),
        ...gifts_change,
      };

      rs.cart_message = cart_message?.data ?? [];

      rs.offers = today_offers?.data?.map((offer: any) => {
        return {
          ...offer,
          gift_products: offer.gifts,
          isReachConditions: offer.success,
          offer_root: offer.id,
          offer_name: offer.title,
        };
      });

      rs.appearance.gift_slider = {...popup?.customize};
      rs.appearance.promotion_message = {...cart_message?.customize};
      rs.appearance.today_offer = {
        ...today_offers?.customize,
        shopify_widget_icon_path: today_offers?.customize?.widget_icon,
        widget_info: {
          ...today_offers?.customize,
        },
      };

      rs.codes = data.codes ?? [];
    } catch (e) {
      customLog('BOGOS track: Error convert resp from api', LogType.ERROR, e);
    }

    return rs;
  }
}
