// NOTE: https://shopify.dev/docs/api/storefront/latest/queries/cart
export const MONEY_FRAGMENT = `#graphql
  fragment Money_BOGOS on MoneyV2 {
    currencyCode
    amount
  }
`;

const DISCOUNT_ALLOCATION_FRAGMENT = `#graphql
fragment DiscountAllocation_BOGOS on CartDiscountAllocation {
    discountedAmount {
        ...Money_BOGOS
    }
    ...on CartAutomaticDiscountAllocation {
        title
    }
    ...on CartCustomDiscountAllocation {
        title
    }
    ...on CartCodeDiscountAllocation {
        code
    }
}
`;

const CART_ITEM_FRAGMENT = `#graphql
  fragment Product_BOGOS on Product {
    handle
    title
    id
    vendor
    productType
    tags
    collections (first: $numberCollections) {
      nodes {
        id
        title
      }
    }
  }

  fragment SellingPlanAllocation_BOGOS on SellingPlanAllocation {
    sellingPlan {
      id
    }
  }

  fragment CartLine_BOGOS on CartLine {
    id
    quantity
    attributes {
      key
      value
    }
    cost {
      totalAmount {
        ...Money_BOGOS
      }
      amountPerQuantity {
        ...Money_BOGOS
      }
      compareAtAmountPerQuantity {
        ...Money_BOGOS
      }
      subtotalAmount {
        ...Money_BOGOS
      }
    }
    sellingPlanAllocation {
      ...SellingPlanAllocation_BOGOS
    }
    discountAllocations {
      ...DiscountAllocation_BOGOS
    }
    merchandise {
      ... on ProductVariant {
        id
        availableForSale
        compareAtPrice {
          ...Money_BOGOS
        }
        price {
          ...Money_BOGOS
        }
        requiresShipping
        title
        image {
          id
          url
          altText
          width
          height
        }
        product {
          ...Product_BOGOS
        }
        selectedOptions {
          name
          value
        }
      }
    }
  }
`;

const CART_INFO_FRAGMENT = `#graphql
  ${CART_ITEM_FRAGMENT}
  ${DISCOUNT_ALLOCATION_FRAGMENT}
  fragment CartDetail_BOGOS on Cart {
    id
    checkoutUrl
    totalQuantity
    buyerIdentity {
      countryCode
      customer {
        id
        email
        firstName
        lastName
        displayName
      }
      email
      phone
    }
    lines(first: $numCartLines) {
      nodes {
        ...CartLine_BOGOS
      }
    }
    cost {
      subtotalAmount {
        ...Money_BOGOS
      }
      totalAmount {
        ...Money_BOGOS
      }
      totalDutyAmount {
        ...Money_BOGOS
      }
      totalTaxAmount {
        ...Money_BOGOS
      }
    }
    note
    attributes {
      key
      value
    }
    discountCodes {
      code
      applicable
    }
  }
` as const;

export const CART_QUERY_FRAGMENT = `#graphql
  ${MONEY_FRAGMENT}
  ${CART_INFO_FRAGMENT}

  query Cart_BOGOS (
    $cartId: ID!, 
    $numCartLines: Int,
    $numberCollections: Int,
    $country: CountryCode, 
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cart(id: $cartId) {
        ...CartDetail_BOGOS
    }
  }
` as const;

export const CART_UPDATE_FRAGMENT = `#graphql
  mutation cartLinesUpdate_BOGOS($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        id
        checkoutUrl
        totalQuantity
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const CART_ADD_FRAGMENT = `#graphql
  mutation cartLinesAdd_BOGOS($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        id
        checkoutUrl
        totalQuantity
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const CART_ATTRIBUTES_UPDATE = `#graphql
  mutation cartAttributesUpdate($attributes: [AttributeInput!]!, $cartId: ID!) {
    cartAttributesUpdate(attributes: $attributes, cartId: $cartId) {
      cart {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const CART_APPLY_DISCOUNT_CODES_FRAGMENT = `#graphql
  mutation cartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart {
        id
        discountCodes {
          applicable
          code
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;
