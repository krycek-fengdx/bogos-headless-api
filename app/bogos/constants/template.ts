import {FGObject} from '../types/bogos';
import widget1 from '../../../public/images/widget-icon-1.png';
import widget2 from '../../../public/images/widget-icon-2.png';
import widget3 from '../../../public/images/widget-icon-3.png';
import widget4 from '../../../public/images/widget-icon-4.png';
import widget5 from '../../../public/images/widget-icon-5.png';
import widget6 from '../../../public/images/widget-icon-6.png';
import blue from '../../../public/images/fg-icon-blue.png';
import green from '../../../public/images/fg-icon-green.png';
import orange from '../../../public/images/fg-icon-orange.png';
import red from '../../../public/images/fg-icon-red.png';
import yellow from '../../../public/images/fg-icon-yellow.png';

export const DEFAULT_TEMPLATE = {
  GIFTS_CART_SECTION_ID: '#sca_fg_cart_section_gifts_slider',
  GIFTS_CART_SECTION: `<div class="slide-container">
                                <div class="fg-section-title">
                                    {{ fg_slider_title }}
                                </div>
                                <div class="glider-contain">
                                    <div class="glider" id="fg-gift-items"></div>
                                    <div>
                                        <button aria-label="Previous" class="glider-prev nav left-nav btn-nav-slide">❮</button>
                                    </div>
                                    <div>
                                        <button aria-label="Next" class="glider-next nav right-nav btn-nav-slide">❯</button>
                                    </div>
                                </div>
                                <div role="tablist" class="dots"></div>
                                
                                {{ sca_fg_disable_slider_section }}
                            </div>`,
  GIFTS_POPUP_SECTION_ID: '#sca_fg_section_gifts_popup',
  GIFTS_POPUP_SECTION: `<div class="slide-container sca-modal-dialog-fg">
                                    <button class="sca-close-modal-fg btn" aria-label="close modal" data-close>✕</button>
                                    <div class="fg-section-title">
                                        {{ fg_slider_title }}
                                    </div>
                                    <div class="glider-contain">
                                        <div class="glider" id="fg-gift-items"></div>
                                        <div>
                                            <button aria-label="Previous" class="glider-prev nav left-nav btn-nav-slide">❮</button>
                                        </div>
                                        <div>
                                            <button aria-label="Next" class="glider-next nav right-nav btn-nav-slide">❯</button>
                                        </div>
                                    </div>
                                    <div role="tablist" class="dots"></div>
                                    
                                    {{ sca_fg_disable_slider_section }}
                                </div>`,
  GIFT_ITEM_SECTION_ID: '#sca_fg_section_gift_item',
  GIFT_ITEM_SECTION: `<div class="d-flex product-item">
                                <div class="product-content">
                                    <div class="top-content">
                                        <a class="gift-original-url" href="{{ fg_product_handle }}" target="_blank">
                                            <img class="product-item-thumbnail" src="{{ fg_product_img }}" alt="{{ fg_product_img_alt }}">
                                            <p class="product-title">{{ fg_product_title }}</p>
                                            <p class="product-title variant-title {{ fg_gifts_check_show_by_variants }}">
                                                <span class="selected-variant {{ fg_check_selected_variant }}">
                                                    {{ fg_variant_title }}
                                                </span> 
                                            </p>
                                        </a>
                                    </div>
                                    <div class="d-flex bottom-content">
                                        <div class="d-flex price-section">
                                            <span class="original-price">
                                                <del>{{ fg_original_price }}</del>
                                            </span>
                                            <span class="gift-price">{{ fg_gift_price }}</span>
                                        </div>
                        
                                        <div class="dropdown {{ fg_gifts_check_show_by_products }}">
                                            <div class="select">
                                                <span class="selected-variant {{ fg_check_selected_variant }}">
                                                    {{ fg_variant_title }}
                                                </span> 
                                                <i class="fa fa-chevron-left"></i>
                                            </div>
                                            <ul class="dropdown-menu">
                                                {{ sca_fg_variant_select_section }}
                                            </ul>
                                        </div>
                          
                                        <button href="javascript:void(0)" class="btn-add-to-cart" data-offer="{{ fg_product_belongs_to_offer }}"
                                            data-variant="{{ fg_variant_id }}" data-attributes="{{ fg_attributes }}" data-code="{{ fg_code }}">
                                            {{ fg_add_to_cart }}
                                        </button>
                                    </div>
                                </div>
                            </div>`,
  GIFT_SELECT_SECTION_ID: '#sca_fg_variant_select_section',
  GIFT_SELECT_SECTION: `<li class="variant-item" data-img="{{ fg_variant_img }}" id="{{ fg_variant_id }}" data-original-id="{{ fg_original_variant_id }}" 
                                data-price="{{ fg_variant_price }}" data-original-price="{{ fg_original_variant_price }}"
                                data-attributes="{{ fg_attributes }}">
                                {{ fg_variant_title }}
                            </li>`,
  DISABLE_SLIDER_SECTION_ID: '#sca_fg_disable_slider_section',
  DISABLE_SLIDER_SECTION: `<div id="sca-hidden-gift-popup">
                                      <input type="checkbox" id="sca-disable-checkbox" class="sca-disable-checkbox" name="sca-disable-checkbox" />
                                      <label class="sca-disable-text" for="sca-disable-checkbox">{{ fg_text_disable_slider }}</label>
                                  </div>`,
  CART_MSG_SECTION_ID: '#sca_fg_cart_message_section',
  CART_MSG_SECTION: `<div id="sca-promotion-glider" class="glider sca-promotion-glider">
                              {{ sca_fg_cart_message_items_section }}
                          </div>`,
  CART_MSG_ITEM_SECTION_ID: '#sca_fg_cart_message_items_section',
  CART_MSG_ITEM_SECTION: `<p class="content-promotion-message">
                                  {{ fg_cart_message }}
                              </p>`,
  GIFT_THUMBNAIL_SECTION_ID: '#sca_fg_gift_thumbnail_section',
  GIFT_THUMBNAIL_SECTION: `<div class="sca-gift-thumbnail-title">{{ fg_gift_thumbnail_title }}</div>

                                  <div class="slide-container" id="fg-gift-thumbnail-title">
                                      <div class="glider-contain">
                                          <div class="glider sca-list-gift-thumbnail">
                                              {{ sca_fg_gift_thumbnail_items_section }}
                                          </div>
                            
                                          <div class="{{ fg_check_show_narrow }}">
                                              <a href="javascript:void(0)" aria-label="Previous" class="glider-prev nav left-nav btn-nav-slide">«</a>
                                              <a href="javascript:void(0)" aria-label="Next" class="glider-next nav right-nav btn-nav-slide">»</a>
                                          </div>
                                          <div role="tablist" class="dots-thumbnail"></div>
                                      </div>
                                  </div>`,
  GIFT_THUMBNAIL_ITEMS_SECTION_ID: '#sca_fg_gift_thumbnail_items_section',
  GIFT_THUMBNAIL_ITEMS_SECTION: `<div class="d-flex product-item">
                                          <a class="gift-original-url" href="/products/{{ fg_product_handle }}" target="_blank">
                                              <img class="product-item-thumbnail sca-gift-image" src="{{ fg_product_img }}" alt="{{ fg_product_img_alt }}">
                                          </a>
                                      </div>`,
  GIFT_ICON_SECTION_ID: '#sca_fg_gift_icon_section',
  GIFT_ICON_SECTION:
    '<img src="{{ fg_gift_icon }}" alt="{{ fg_gift_icon_alt }}" class="{{ fg_class_product_or_collection_page }}" />',
  TODAY_OFFER_SECTION_ID: '#sca_fg_today_offer_section',
  TODAY_OFFER_SECTION: `<div id="sca-today-offer-wrap">
                                    <div class="sca-fg-header">
                                      <div class="sca-fg-header-title">
                                        <span class="sca-fg-today-offer-title">{{ sca_fg_today_offer_title }}</span>
                                        <span class="sca-fg-close-today-offer" aria-label="close" data-close>
                                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#5e5873" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                          </svg>
                                        </span>
                                      </div>
                                      <span class="sca-fg-today-offer-subtitle">{{ sca_fg_today_offer_subtitle }}</span>
                                    </div>
                                
                                    <div class="sca-fg-body">
                                      <div class="sca-fg-offers">
                                
                                      </div>
                                    </div>
                                    <div class="sca-fg-footer">
                                      <span class="sca-fg-footer-content">
                                        Powered by
                                        <a target="_blank" style="color: #5E5873;" href="https://apps.shopify.com/freegifts?utm_source=todayoffer&utm_medium=todayoffer_brandmark">
                                          BOGOS
                                        </a>
                                      </span>
                                    </div>
                                  </div>`,
  TODAY_OFFER_ITEM_SECTION_ID: '#sca_fg_today_offer_item_section',
  TODAY_OFFER_ITEM_SECTION: `<div class="sca-fg-offer" data-fg-offer-id="{{ sca_fg_offer_id }}">
                                      <div class="sca-offer-info">
                                        <img
                                          class="sca-img-offer"
                                          width="50"
                                          height="50"
                                          loading="eager"
                                          src="{{ sca_fg_offer_img }}"
                                        >                     
                                         <b class="sca-offer-title" sca-fg-today-offer-title-tooltip="{{ sca_fg_offer_title_tooltip }}" style="cursor: default">{{ sca_fg_offer_title }}</b>                                                                             
                                      </div>
                                      <span>
                                        <svg class="sca-fg-icon-success sca-hide sca-fg-icon-success-anim" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                                          <circle class="sca-fg-icon-success-circle" cx="26" cy="26" r="25" fill="none"></circle>
                                          <path class="sca-fg-icon-success-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"></path>
                                        </svg>
                                      </span>
                                    </div>`,
  TODAY_OFFER_WIDGET_ID: '#sca_fg_today_offer_widget',
  TODAY_OFFER_WIDGET: `<img id="sca-fg-today-offer-widget-img" src="{{ sca_fg_today_offer_widget }}" alt="fg-widget-today-offer"/>
                      <span class="sca-fg-title-icon-widget">{{ sca-fg-title-icon-widget-content }}</span>
                      <span class="sca-fg-count-offers"></span>`,
};

export const TodayOfferImgs: FGObject = {
  'widget-icon-1.png': widget1,
  'widget-icon-2.png': widget2,
  'widget-icon-3.png': widget3,
  'widget-icon-4.png': widget4,
  'widget-icon-5.png': widget5,
  'widget-icon-6.png': widget6,
};

export const GiftIconImgs: FGObject = {
  'fg-icon-blue.png': blue,
  'fg-icon-green.png': green,
  'fg-icon-orange.png': orange,
  'fg-icon-red.png': red,
  'fg-icon-yellow.png': yellow,
};

export const TodayOfferImgsLink: FGObject = {
  'widget-icon-1.png':
    'https://d33a6lvgbd0fej.cloudfront.net/ZmctdGVzdC1pbnRlZ3JhdGUtYXBwcy5teXNob3BpZnkuY29t/custom-widget-icon-freegift_1697535121.png',
  'widget-icon-2.png':
    'https://d33a6lvgbd0fej.cloudfront.net/ZmctdGVzdC1pbnRlZ3JhdGUtYXBwcy5teXNob3BpZnkuY29t/custom-widget-icon-freegift_1697535245.png',
  'widget-icon-3.png':
    'https://d33a6lvgbd0fej.cloudfront.net/ZmctdGVzdC1pbnRlZ3JhdGUtYXBwcy5teXNob3BpZnkuY29t/custom-widget-icon-freegift_1697535270.png',
  'widget-icon-4.png':
    'https://d33a6lvgbd0fej.cloudfront.net/ZmctdGVzdC1pbnRlZ3JhdGUtYXBwcy5teXNob3BpZnkuY29t/custom-widget-icon-freegift_1697535307.png',
  'widget-icon-5.png':
    'https://d33a6lvgbd0fej.cloudfront.net/ZmctdGVzdC1pbnRlZ3JhdGUtYXBwcy5teXNob3BpZnkuY29t/custom-widget-icon-freegift_1697535343.png',
  'widget-icon-6.png':
    'https://d33a6lvgbd0fej.cloudfront.net/ZmctdGVzdC1pbnRlZ3JhdGUtYXBwcy5teXNob3BpZnkuY29t/custom-widget-icon-freegift_1697535382.png',
};

export const FREEGIFTS_STYLE = '';

export const PREFIX_HANDLE_GIFT = 'sca_clone_freegift';

export const TAG_FREEGIFT = 'bogos-gift';
