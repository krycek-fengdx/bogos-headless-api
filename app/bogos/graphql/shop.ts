export const SHOP_QUERY_FRAGMENT = `#graphql
  query SHOP_BOGOS {
    shop {
      id
      name
      metafield(namespace: "secomapp", key: "freegifts_data") {
        id
        value
      }
    }
  }
` as const;
