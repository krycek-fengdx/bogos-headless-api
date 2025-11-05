import {createStorefrontClient} from '@shopify/hydrogen-react';
import {Shop} from '@shopify/hydrogen/storefront-api-types';

import {
  CART_ADD_FRAGMENT,
  CART_APPLY_DISCOUNT_CODES_FRAGMENT,
  CART_ATTRIBUTES_UPDATE,
  CART_QUERY_FRAGMENT,
  CART_UPDATE_FRAGMENT,
  CUSTOMER_ORDERS_QUERY,
  PRODUCT_FRAGMENT,
} from '../graphql';
import {SHOP_QUERY_FRAGMENT} from '../graphql/shop';
import {LogType} from '../types/bogos';
import {
  BogosCredential,
  CartInfoParams,
  CustomerInfoParams,
  StorefrontApiParams,
  StorefrontClient,
  UpdateCartAttrParams,
  UpdateCartParams,
} from '../types/shopify';
import {customLog, getVariantShopifyId} from '../utils';

export default class StorefrontApi {
  private credential: BogosCredential;
  private clientStorefront: StorefrontClient;
  private storefrontApiUrl: string;
  private publicTokenHeaders: Record<string, string>;
  private params: StorefrontApiParams;

  constructor(credential: BogosCredential, params: StorefrontApiParams) {
    this.credential = credential;
    this.clientStorefront = createStorefrontClient({
      publicStorefrontToken: this.credential.publicStorefrontToken,
      storeDomain: this.credential.storeDomain,
      storefrontApiVersion: this.credential.storefrontApiVersion,
    });

    this.storefrontApiUrl = this.clientStorefront.getStorefrontApiUrl();
    this.publicTokenHeaders = this.clientStorefront.getPublicTokenHeaders();
    this.params = params;
  }

  public async getCartInfo(params: CartInfoParams) {
    if (!params.cartId) {
      customLog('Bogos track: Invalid cart id', LogType.ERROR);
      return;
    }

    const variables = {
      ...params,
      ...this.params,
    };

    return await this.fetchData(CART_QUERY_FRAGMENT, 'POST', variables);
  }

  public async getCustomerInfo(params: CustomerInfoParams) {
    if (!params.customerAccessToken) {
      customLog('Bogos track: Invalid customer access token', LogType.ERROR);
      return;
    }

    const variables = {
      ...params,
      ...this.params,
    };

    return await this.fetchData(CUSTOMER_ORDERS_QUERY, 'POST', variables);
  }

  public async updateCart(params: UpdateCartParams) {
    if (!params.cartId) {
      customLog('Bogos track: Invalid cart id', LogType.ERROR);
      return;
    }

    const variables = {
      ...params,
      ...this.params,
    };

    return await this.fetchData(CART_UPDATE_FRAGMENT, 'POST', variables, true);
  }

  public async addGiftToCart(params: UpdateCartParams) {
    if (!params.cartId) {
      customLog('Bogos track: Invalid cart id', LogType.ERROR);
      return;
    }

    const variables = {
      ...params,
      ...this.params,
    };

    return await this.fetchData(CART_ADD_FRAGMENT, 'POST', variables, true);
  }

  public async applyDiscountCodes(params: {cartId?: string; discountCodes: string[]}) {
    if (!params.cartId) {
      customLog('Bogos track: Invalid cart id', LogType.ERROR);
      return;
    }

    const variables = {
      ...params,
      ...this.params,
    };

    return await this.fetchData(
      CART_APPLY_DISCOUNT_CODES_FRAGMENT,
      'POST',
      variables,
    );
  }

  public async updateCartAttr(params: UpdateCartAttrParams) {
    if (!params.cartId) {
      customLog('Bogos track: Invalid cart id', LogType.ERROR);
      return;
    }

    const variables = {
      ...params,
      ...this.params,
    };

    return await this.fetchData(
      CART_ATTRIBUTES_UPDATE,
      'POST',
      variables,
      true,
    );
  }
  
  public async getVariantsInfo(params: any[]) {
    const variables = {
      ids: params.map((id) =>
        `${id}`.includes('gid') ? id : getVariantShopifyId(id),
      ),
      ...this.params,
    };

    return await this.fetchData(PRODUCT_FRAGMENT, 'POST', variables);
  }

  public async getDataOffers() {
    return await this.fetchData(SHOP_QUERY_FRAGMENT, 'POST', {}).then(
      async (rs) => {
        const shop: Shop = rs?.data?.shop;
        return await fetch(shop?.metafield?.value ?? 'fg-undefined')
          .then((rs) => rs.text())
          .then((rs) =>
            JSON.parse(
              rs
                .split(';/* END_FG_DATA */')
                .shift()
                ?.split('window.fgData=')
                .pop() ?? '{}',
            ),
          )
          .catch((e) => {
            customLog('Bogos track: Cannot get data offers', LogType.ERROR, e);
            return {};
          });
      },
    );
  }

  private async fetchData(
    query: string,
    method: 'GET' | 'HEAD' | 'PUT' | 'POST' | 'PATH' | 'DELETE',
    variables: {
      [key: string]: any;
    },
    isRendering: boolean = false,
  ): Promise<any> {
    const options: RequestInit = {
      headers: this.publicTokenHeaders,
      method: method,
    };

    let uri = new URL(this.storefrontApiUrl);
    if (['GET', 'HEAD'].includes(method)) {
      Object.keys(variables).forEach((k) => {
        if (variables[k]) uri.searchParams.set(k, variables[k] || '');
      });
    } else {
      options.body = JSON.stringify({
        query,
        variables,
      });
    }

    return await fetch(uri.toString(), options)
      .then((rs) => rs.json())
      .then((rs) => rs);
  }
}
