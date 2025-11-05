import {Await, useLoaderData} from '@remix-run/react';
import {Suspense} from 'react';
import type {
  CartApiQueryFragment,
  FooterQuery,
  HeaderQuery,
} from 'storefrontapi.generated';
import {Aside} from '~/components/Aside';
import {Footer} from '~/components/Footer';
import {Header, HeaderMenu} from '~/components/Header';
import {CartMain} from '~/components/Cart';
import {
  PredictiveSearchForm,
  PredictiveSearchResults,
} from '~/components/Search';
import {BOGOS} from '~/bogos';
import { APP_ENV } from '~/bogos/types/bogos';

import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/remix"

export type LayoutProps = {
  cart: Promise<CartApiQueryFragment | null>;
  children?: React.ReactNode;
  footer: Promise<FooterQuery>;
  header: HeaderQuery;
  isLoggedIn: boolean;
  env: Env;
};

export function Layout({
  cart,
  children = null,
  footer,
  header,
  isLoggedIn,
  env,
}: LayoutProps) {
  return (
    <>
      <CartAside cart={cart} env={env} />
      <SearchAside />
      <MobileMenuAside menu={header.menu} />
      <Header header={header} cart={cart} isLoggedIn={isLoggedIn} />
      <main>{children}</main>
      <Suspense>
        <Await resolve={footer}>
          {(footer) => <Footer menu={footer.menu} />}
        </Await>
      </Suspense>

      <Analytics />
      <SpeedInsights />
    </>
  );
}

function CartAside({cart, env}: {cart: LayoutProps['cart']; env: Env}) {
  const loaderData = useLoaderData();

  return (
    <Aside id="cart-aside" heading="CART">
      <Suspense fallback={<p>Loading cart ...</p>}>
        <Await resolve={cart}>
          {(cart) => {
            return (
              <>
                <BOGOS
                  cart={cart}
                  customerAccessToken={
                    loaderData?.customerAccessToken?.accessToken
                  }
                  publicStoreDomain={env.PUBLIC_STORE_DOMAIN}
                  publicStorefrontApiToken={env.PUBLIC_STOREFRONT_API_TOKEN}
                  publicStorefrontApiVersion={'2023-10'}
                  bogosAccessToken={env.BOGOS_ACCESS_TOKEN ?? ''}
                  others={{env: 'production' as APP_ENV}}
                />
                <CartMain cart={cart} layout="aside" />
              </>
            );
          }}
        </Await>
      </Suspense>
    </Aside>
  );
}

function SearchAside() {
  return (
    <Aside id="search-aside" heading="SEARCH">
      <div className="predictive-search">
        <br />
        <PredictiveSearchForm>
          {({fetchResults, inputRef}) => (
            <div>
              <input
                name="q"
                onChange={fetchResults}
                onFocus={fetchResults}
                placeholder="Search"
                ref={inputRef}
                type="search"
              />
              &nbsp;
              <button type="submit">Search</button>
            </div>
          )}
        </PredictiveSearchForm>
        <PredictiveSearchResults />
      </div>
    </Aside>
  );
}

function MobileMenuAside({menu}: {menu: HeaderQuery['menu']}) {
  return (
    <Aside id="mobile-menu-aside" heading="MENU">
      <HeaderMenu menu={menu} viewport="mobile" />
    </Aside>
  );
}
