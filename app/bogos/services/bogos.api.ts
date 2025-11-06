import sign from 'jwt-encode';
import * as LZString from 'lz-string';

import {API_BOGOS_PARTNER} from '../constants/api';
import {APP_ENV, LogType, ProductInfo} from '../types/bogos';
import {BogosCredential} from '../types/shopify';
import {customLog} from '../utils';

export default class BogosAPI {
  private BOGOS_API = '/api-partner/bogos';
  private GIFT_CUSTOMIZE_API = '/api-partner/gift-customize';
  private SYNC_QTY_API = '/api-partner/products-sync-quantity';

  private credential?: BogosCredential = {
    storeDomain: '',
    publicStorefrontToken: '',
    storefrontApiVersion: '',
    bogosAccessToken: '',
  };
  private env?: APP_ENV;

  constructor(credential?: BogosCredential, env?: APP_ENV) {
    this.getCredential(credential);
    this.env = env ?? APP_ENV.PRODUCTION;
  }

  private getCredential(credential?: BogosCredential) {
    try {
      this.credential =
        credential ??
        (
          JSON.parse(
            LZString.decompressFromBase64(
              window.FGSECOMAPP.propertiesBogos ?? '',
            ),
          ) as any
        )?.credential;
    } catch (e) {
      customLog('BOGOS track: Error crate BOGOS-API', LogType.ERROR, e);
    }
  }

  private baseData = () => {
    this.getCredential();
    const {customer, productsByID, customerLocation, others, fg_codes} =
      window.FGSECOMAPP;

    return {
      shop: this.credential?.storeDomain,
      customer: customer ?? {},
      productsQuantity: Object.values(productsByID ?? {}),
      other: {
        countryCode: customerLocation,
        toFixed: others?.toFixed ?? 2,
        fgCodes: fg_codes ?? [],
        enableForAllCondition: others?.enableForAllCondition ?? false,
        // isHeadless: true,
      },
    };
  };

  public async checkAllOffers() {
    const {cartItems} = window.FGSECOMAPP;
    const variables = {
      ...this.baseData(),
      cart: cartItems ?? [],
    };

    return await this.fetchData(this.BOGOS_API, 'POST', variables);
  }

  public async productsHasGift(products: ProductInfo[]) {
    const variables = {
      ...this.baseData(),
      products,
    };

    return await this.fetchData(this.GIFT_CUSTOMIZE_API, 'POST', variables);
  }

  public async getInfoSyncQty() {
    const variables = {
      shop: this.credential?.storeDomain,
    };

    return await this.fetchData(this.SYNC_QTY_API, 'POST', variables);
  }

  private generateHeaders() {
    const iat = Math.floor(new Date().getTime() / 1000);
    const payload = {
      iat,
      exp: iat + 10,
      nbf: iat,
      iss: this.credential?.storeDomain,
      integration: this.credential?.storeDomain,
    };

    const secretKey = this.credential?.bogosAccessToken ?? '';
    const token = sign(payload, secretKey);

    return {
      Authorization: `Bearer ${token}`,
      verify: this.credential?.storeDomain ?? '',
      'Content-Type': 'application/json',
    };
  }

  private async fetchData(
    path: string,
    method: 'GET' | 'HEAD' | 'PUT' | 'POST' | 'PATH' | 'DELETE',
    variables: {
      [key: string]: any;
    },
  ): Promise<any> {
    const options: RequestInit = {
      headers: this.generateHeaders(),
      method: method,
    };
    const genPath = `${this.env === APP_ENV.DEVELOPMENT ? '/node' : ''}${path}`;

    let uri = new URL(
      genPath,
      API_BOGOS_PARTNER[this.env ?? APP_ENV.PRODUCTION],
    );
    if (['GET', 'HEAD'].includes(method)) {
      Object.keys(variables).forEach((k) => {
        if (variables[k]) uri.searchParams.set(k, variables[k] || '');
      });
    } else {
      options.body = JSON.stringify(variables);
    }

    return await fetch(uri.toString(), options).then((rs) => {
      if (rs.ok) return rs.json();

      throw new Error('Failed BOGOS request');
    });
  }
}
