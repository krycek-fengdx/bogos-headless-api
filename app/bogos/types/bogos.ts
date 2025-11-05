import { Cart, Customer } from "@shopify/hydrogen/storefront-api-types";
import BogosAPI from "../services/bogos.api";

export interface FGSECOMAPPType {
  is_done_bogos?: boolean;
  is_done_cart?: boolean;
  is_done_customer?: boolean;
  settings?: Setting;
  others?: OthersSetting;
  offers?: Offer[];
  fgData?: Offer[];
  appearance?: Appearance;
  arrOfferAdded?: ArrOfferAdded[];
  cart?: Cart;
  cartItems?: CartItem[];
  customerLocation?: string;
  productsByID?: FGObject;
  productsInPage?: ProductsInPage;
  fg_codes?: string[];
  customer?: FGObject & {
    orders?: {
      created_at: number;
      financial_status: string;
      total_price: number;
    }[];
    tags?: string[];
    last_order?: number;
    last_total?: number;
    freegifts?: any[];
    email?: string;
    orders_count?: number;
    total_spent?: number;
  };
  customerRoot?: Customer;
  maxOfferPriority?: number;
  isUpdateCart?: boolean;
  isDelayShowAdded?: any;
  cartItemCurrency?: string;
  cartCurrency?: string;
  giftIcon?: string;
  configCustomize?: FGObject;
  gifts_id?: number[];
  cart_message?: any;
  bogosAPI?: BogosAPI;

  propertiesBogos?: string;
  [key: string]: any;
}

export enum FG_EVENTS {
  SHOW_GIFT_SLIDER = "fg-gifts:show-slider",
  SHOW_GIFT_THUMBNAIL = "fg-gifts:show-thumbnail",
  GIFT_UPDATED = "fg-gifts:updated",
  GIFT_ADDED = "fg-gifts:added",
  CART_AUTO_UPDATED = "fg-cart:auto-updated",
  GIFT_TO_CART = "fg-gifts:render-cart",
  START_PROCESS_CART = "fg-cart:start-process",
  END_PROCESS_CART = "fg-cart:end-process",
  START_VALIDATE_CHECKOUT = "fg-checkout:start",
  END_VALIDATE_CHECKOUT = "fg-checkout:end",
  FG_OVERRIDE_FETCH = "fg-fetch:override",
  FG_OVERRIDE_XHR_OPEN = "fg-xhr:open",
  FG_OVERRIDE_XHR_SEND = "fg-xhr:send",
  BOGOS_DATA_LOADED = "fg-data:loaded",
}

export enum DiscountType {
  PERCENTAGE = "percentage",
  FIXED_AMOUNT = "fixed_amount",
}

export enum UnitCondition {
  NUMBERS_OF_PRODUCTS = "number_of_products",
  MONEY = "money",
}

export enum ProductNarrowType {
  TYPE = "product_types",
  VENDOR = "product_vendors",
  COLLECTION = "product_collections",
  VARIANT = "variants_ids",
}

export enum GiftShouldBeTheSameType {
  VARIANT = "variant",
  PRODUCT = "product",
}

export enum CalGiftDiscountType {
  CURRENT_PRICE = "current_price",
  COMPARE_AT_PRICE = "compare_at_price",
}

export enum GiftPrice {
  CURRENT_PRICE = "original_price",
  COMPARE_AT_PRICE = "original_compare_at_price",
}

export enum OverrideCheckout {
  DEFAULT = "default",
  TRIGGER_BODY = "trigger_body",
  CLONE_CHECKOUT = "clone_checkout",
}

export enum SyncQuantity {
  STOP_OFFER = "stop_offer",
  CONTINUE_SELLING = "continue_selling",
}

export enum ShowGiftsBy {
  PRODUCT = "by_products",
  VARIANT = "by_variants",
}

export enum TodayOfferPosition {
  BOTTOM_LEFT = "bottom_left",
  BOTTOM_RIGHT = "bottom_right",
}

export enum TodayOfferType {
  ICON = "icon",
  ICON_AND_TITLE = "icon_and_title",
}

export type ArrOfferAdded = {
  variant_id: number;
  belongs_to_offer: string;
  quantity: number;
  offer_id?: string;
};

export enum InEx {
  INCLUDE = "include",
  EXCLUDE = "exclude",
}

export enum ConditionRelationship {
  AND = "and",
  OR = "or",
}

export type FGObject = {
  [key: string]: any;
};

export type BaseObj = {
  id: number;
  title: string;
};

export type CartItem = {
  id: string;
  belongs_to_offer?: string;
  cal_gift_for_other_rules?: boolean;
  variant_id: number;
  product_id: number;
  product_title: string;
  handle: string;
  vendor?: string;
  product_type?: string;
  collections?: BaseObj[];
  price: number;
  compare_at_price?: number;
  quantity: number;
  selling_plan_allocation?: {
    selling_plan?: {
      id?: string;
      name?: string;
    };
  };
  currency?: string;
  tags?: string[];
  [key: string]: any;
};

export type Setting = {
  admin_api_access_token?: string[];
  auto_add_gift: boolean;
  barcode?: string;
  cal_gift_discount: CalGiftDiscountType;
  compare_gift_price_with_product: boolean | CalGiftDiscountType;
  delete_gift_after_turn_off_offer: boolean;
  gift_format?: string;
  manual_input_inventory: boolean;
  mode_override_checkout: OverrideCheckout;
  not_show_gift_if_already_on_cart: boolean;
  notify_via_email?: object;
  select_one_gift_price: boolean;
  sync_quantity: false | SyncQuantity;
  type_seo?: string;
  using_draft_order: boolean;
};

export type Appearance = {
  gift_slider: GiftSlider;
  gift_icon: GiftIcon;
  promotion_message: PromotionMessage;
  today_offer: TodayOffer;
};

export type PromotionMessage = {
  show_on_cart_page: boolean;
  text_color: string;
  background_color: string;
};

export type GiftSlider = {
  general: {
    gift_popup_title: string;
    add_to_cart_btn_title: string;
    running_text: string;
    select_gift_btn: string;
    show_product_title: boolean;
    show_variant_title: boolean;
    show_pagination: boolean;
    show_gift_for_customer: ShowGiftsBy;
    number_product_slider: number;
  };
  color: {
    gift_slider_title_color: string;
    product_title_color: string;
    original_price_color: string;
    discounted_price_color: string;
    add_to_cart_color: string;
    add_to_cart_btn_color: string;
  };
  others: {
    hidden_brand_mark: boolean;
    gift_img_size: string;
  };
  disable_slider_checkbox: {
    enable: boolean;
    time: number;
    text: string;
  };
};

export type TodayOffer = {
  widget_icon_path: string;
  shopify_widget_icon_path: string;
  widget_info: {
    show_widget: boolean;
    widget_position: TodayOfferPosition;
    widget_title: string;
    widget_subtitle: string;
    icon_widget_title?: string;
    widget_icon_style?: TodayOfferType;
  };
  widget_color?: {
    body_background_color: string;
    header_background_color: string;
    offer_default_color: string;
    offer_success_color: string;
    offer_title_color: string;
    widget_subtitle_color: string;
    widget_title_color: string;
  };
};

export type GiftIcon = {
  gift_icon_path: string;
  shopify_gift_icon_path: string;
  product_page: {
    gift_icon: {
      status: boolean;
      size: number;
    };
    gift_thumbnail: {
      status: boolean;
      size: number;
      title: string;
    };
  };
  collection_page: {
    status: boolean;
    size: number;
  };
};

export type VariantCondition = {
  id: number;
  image?: string;
  price: number;
  title: string;
};

export type ProductCondition = {
  id: number;
  image?: string;
  title: string;
  handle: string;
  status: string | "ACTIVE" | "PENDING" | "DRAFT";
  vendor?: string;
  variant: VariantCondition[];
  product_tag?: string[];
  product_type?: string;
  total_variants: number;
  variant_last_cursor: string;
};

export type ProductNarrow = {
  type: ProductNarrowType;
  value: {
    [key: string]: string | ProductCondition;
  };
};

export type OfferCondition = {
  id: number;
  offer_id: number;
  is_multiply?: boolean;
  min_amount: number;
  max_amount?: number;
  product_narrow: ProductNarrow[];
  unit: UnitCondition;
};

export type GiftItem = {
  belongs_to_offer?: string;
  id: number;
  gift_product_id: number;
  discount_type: DiscountType;
  discount_value: number;
  original_price: number;
  original_compare_at_price?: number;
  original_product_shopify_id: number;
  original_variant_shopify_id: number;
  price: number;
  product_shopify_id: number;
  variant_shopify_id: number;
  variant_title: string;
  thumbnail?: string;
  pivot: {
    offer_id: number;
    gift_item_id: null;
  };
  gift_product: GiftProduct;
  cal_gift_price?: number;
  compare_gift_price?: number;
  attributes?: {
    key: string;
    value: string;
  }[];
  properties?: {
    [key: string]: string;
  };
};

export type GiftProduct = {
  belongs_to_offer?: string;
  title: string;
  original_product_handle: string;
  clone_product_handle: string;
  thumbnail?: string;
  product_shopify_id: number;
  original_product_shopify_id: number;
  variants: GiftItem[];
  code?: string;
};

export type SubCondition = {
  customer_tags?: {
    type_customer_tags: InEx;
    value_customer_tags: string[];
  };
  customer_locations?: {
    type_customer_locations: InEx;
    value_customer_locations: string[];
  };
  specific_link_address?: string;
  subscription_products?: {
    is_only: boolean;
  };
  customer_order_history?: {
    order_created_from?: string;
    number_of_order: {
      max_amount?: number;
      min_amount?: number;
    };
    total_spent_on_last_order: {
      max_amount?: number;
      min_amount?: number;
    };
    total_spend_on_order_history?: {
      max_amount?: number;
      min_amount?: number;
    };
    have_not_got_gift_from_this_offer?: boolean;
  };
};

export type Offer = {
  id: string;
  shop_id: string;
  offer_name: string;
  offer_description?: string;
  promotion_message?: string;
  start_time: string | Date;
  end_time?: string | Date;
  condition_relationship?: ConditionRelationship;
  gift_settings: {
    discount: {
      type: DiscountType;
      value: number;
    };
    auto_add_all_gifts: boolean;
    customer_will_receive: string;
    cal_gift_for_other_rules: boolean;
    number_of_gift_can_receive: number;
  };
  gift_should_the_same: {
    type: GiftShouldBeTheSameType;
    status: boolean;
  };
  sub_conditions?: SubCondition;
  priority: number;
  stop_lower_priority: boolean;
  status: boolean;
  loading: string;
  gift_products: GiftProduct[];
  offer_conditions: OfferCondition[];
  gift_items: GiftItem[];
  offer_root: string;
  giftsAdded: CartItem[];
  giftsAddedInvalid: CartItem[];
  gifts_valid: GiftProduct[];
  count_down_quantity?: number;
  count_down_value?: number;
  giftsAvailable?: number;
  isReachConditions?: boolean;
};

export type OfferHasGifts = Offer & {
  offerName: string;
  offerPriority: number;
  stopLowerPriority: boolean;
  gifts: GiftProduct[];
  offer: Offer;
};

export type OthersSetting = {
  isPopUp?: boolean;
  customGiftImgSize?: string;
  enableToastAdded?: boolean;
  scaTextNotifySuccess?: string;
  localesFormat?: string;
  currencyCode?: string;
  currencyRate?: number;
  useRateForOffer?: boolean;
  disableBogosAttrCart?: boolean;
  disableReloadCartUpdated?: boolean;
  renderCart?: Function;
  useCart?: boolean;
  useCustomer?: boolean;
  prefixProduct?: string;
  numberOrders?: number;
  toFixed?: number;
  debug?: boolean;
  enableForAllCondition?: boolean;
  env?: APP_ENV;
};

export type BogosCheckCartValidParams = {
  cart?: Cart | FGObject;
  reloadIfInvalid?: boolean;
  callback?: Function;
};

export type FilterVariant = {
  id: string | number;
  title: string;
  price?: string | number;
};

export type ProductInfo = {
  id: string | number;
  handle: string;
  title: string;
  price_max?: string | number;
  collections?: {
    id: string | number;
    title?: string;
  }[];
  product_type?: string;
  vendor?: string;
  variants?: FilterVariant[];
};

export type ProductsInPage = {
  [key: string]: {
    info: ProductInfo;
    variants_has_gift: { [key: string]: GiftProduct[] };
    gifts_will_receive: GiftProduct[];
    enableForAllCondition?: boolean;
  };
};

export interface BogosCheckProductHasGiftsParams {
  product: ProductInfo;
  selectedVariant?: FilterVariant;
  enableForAllCondition?: boolean;
  page?: "collection" | "product";
}

export interface BOGOSCartMessageParams {
  delay?: number;
  toFixed?: number;
}

export enum LogType {
  LOG = "log",
  ERROR = "error",
  DEBUG = "debug",
  INFO = "info",
}

export enum APP_ENV {
  PRODUCTION = "production",
  DEVELOPMENT = "development",
  TEST = "test",
}
