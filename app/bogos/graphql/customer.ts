import { MONEY_FRAGMENT } from "./cart";

const ORDER_ITEM_FRAGMENT = `#graphql
  fragment OrderItem_BOGOS on Order {
    totalPrice {
      amount
      currencyCode
    }
    financialStatus
    fulfillmentStatus
    id
    lineItems(first: $numberOrderLines) {
      nodes {
        title
        quantity
        currentQuantity
        discountedTotalPrice {
          ...Money_BOGOS
        }
        originalTotalPrice {
          ...Money_BOGOS
        }
        variant {
          id
          title
          price {
            ...Money_BOGOS
          }
          product {
            id
            title
            handle
            tags
          }
        }
        discountAllocations {
          allocatedAmount {
            ...Money_BOGOS
          }
          discountApplication {
            __typename
            ...on ManualDiscountApplication {
              title
              value {
                ...Money_BOGOS
              }
            }
            ...on ScriptDiscountApplication {
              title
              value {
                ...Money_BOGOS
              }
            }
            ...on AutomaticDiscountApplication {
              title
              value {
                ...Money_BOGOS
              }
            }
            ...on DiscountCodeApplication {
              code
              value {
                ...Money_BOGOS
              }
            }
          }
        }
      }
    }
    orderNumber
    processedAt
  }
` as const;

const CUSTOMER_FRAGMENT = `#graphql
  fragment CustomerOrders_BOGOS on Customer {
    id
    email
    firstName
    lastName
    displayName
    tags
    numberOfOrders
    orders (
      sortKey: PROCESSED_AT,
      reverse: true,
      first: $numberOrders,
    ) {
      nodes {
        ...OrderItem_BOGOS
      }
      pageInfo {
        hasPreviousPage
        hasNextPage
        startCursor
        endCursor
      }
    }
  }

  ${ORDER_ITEM_FRAGMENT}
` as const;

// NOTE: https://shopify.dev/docs/api/storefront/latest/queries/customer
export const CUSTOMER_ORDERS_QUERY = `#graphql
  ${CUSTOMER_FRAGMENT}
  ${MONEY_FRAGMENT}

  query Customer_BOGOS (
    $country: CountryCode
    $customerAccessToken: String!
    $numberOrders: Int
    $numberOrderLines: Int
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    customer(customerAccessToken: $customerAccessToken) {
      ...CustomerOrders_BOGOS
    }
  }
` as const;
