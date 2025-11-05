import {
  AttributeInput,
  CartLineInput,
  CartLineUpdateInput,
  CountryCode,
  LanguageCode,
  Scalars,
} from '@shopify/hydrogen/storefront-api-types';

export interface BogosCredential {
  storeDomain: string;
  publicStorefrontToken: string;
  storefrontApiVersion: string;
  bogosAccessToken: string;
}

export type StorefrontClient = {
  getShopifyDomain: (props?: any) => string;
  getStorefrontApiUrl: (props?: any) => string;
  getPrivateTokenHeaders: (props?: any) => Record<string, string>;
  getPublicTokenHeaders: (props?: any) => Record<string, string>;
};

export type StorefrontApiParams = {
  country?: CountryCode;
  language?: LanguageCode;
  [key: string]: string | undefined;
};

export type CartInfoParams = {
  cartId?: Scalars['ID'];
  numCartLines: Scalars['Int'];
  numberCollections: Scalars['Int'];
};

export type CustomerInfoParams = {
  customerAccessToken?: Scalars['String'];
  numberOrders: Scalars['Int'];
  numberOrderLines: Scalars['Int'];
};

export type UpdateCartParams = {
  cartId?: Scalars['ID'];
  lines: [CartLineUpdateInput] | [CartLineInput]
};

export type UpdateCartAttrParams = {
  cartId?: Scalars['ID'];
  attributes: [AttributeInput]
};
