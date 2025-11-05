import { MONEY_FRAGMENT } from "./cart";

export const PRODUCT_FRAGMENT = `#graphql
  ${MONEY_FRAGMENT}

  fragment Product_BOGOS on Product {
    handle
    title
    id
    vendor
    productType
    tags
  }

  query getVariants(
    $ids: [ID!]!,
  ) {
    nodes(ids: $ids) {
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