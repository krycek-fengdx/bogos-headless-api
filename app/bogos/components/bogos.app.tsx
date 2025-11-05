import { Cart, Customer } from "@shopify/hydrogen/storefront-api-types";
import { Fragment, useEffect, useMemo } from "react";

import BogosCore from "../services/bogos.core";
import { FGSECOMAPPType, OthersSetting } from "../types/bogos";
import { BogosCredential } from "../types/shopify";

import FREEGIFTS_STYLE from "../../../public/styles/freegifts-main.css";

interface Props {
  cart: Cart | any;
  customer?: Customer;
  publicStoreDomain: string;
  publicStorefrontApiToken: string;
  publicStorefrontApiVersion: string;
  bogosAccessToken: string;
  customerAccessToken?: string;
  others?: OthersSetting;
  renderCart?: Function;
}

declare global {
  interface Window {
    FGSECOMAPP: FGSECOMAPPType;
  }
}

const BOGOS = (props: Props) => {
  const {
    cart,
    customerAccessToken,
    publicStoreDomain,
    publicStorefrontApiVersion,
    publicStorefrontApiToken,
    bogosAccessToken,
    customer,
    others,
    renderCart,
  } = props;

  const credential: BogosCredential = {
    storeDomain: publicStoreDomain,
    publicStorefrontToken: publicStorefrontApiToken,
    storefrontApiVersion: publicStorefrontApiVersion,
    bogosAccessToken,
  };

  const BOGOS = useMemo(
    () =>
      new BogosCore(
        credential,
        {},
        {
          ...others,
          renderCart,
        }
      ),
    []
  );

  useEffect(() => {
    BOGOS.fetchCart(cart);
  }, [JSON.stringify(cart)]);

  useEffect(() => {
    BOGOS.fetchCustomer(customerAccessToken);
  }, [customerAccessToken]);

  useEffect(() => {
    BOGOS.fetchCustomer(customer);
  }, [customer]);

  return (
    <Fragment>
      <link rel="stylesheet" href={FREEGIFTS_STYLE} />
    </Fragment>
  );
};

export default BOGOS;
