import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/user/home/home';
import { ShopPageComponent } from './pages/user/shop/shop';
import { ProductDetailPageComponent } from './pages/user/product-details/product-details';
import { CartPageComponent } from './pages/user/cart/cart';
import { CheckoutPageComponent } from './pages/user/checkout/checkout';
import { NotFoundPageComponent } from './pages/error/error';
import { LoginPageComponent } from './pages/auth/login/login';
import { AccountPageComponent } from './pages/auth/profile/profile';
import { ForgotPasswordPageComponent } from './pages/auth/forgot-password/forgot-password';
import { ResetPasswordPageComponent } from './pages/auth/reset-password/reset-password';
import { WishlistPageComponent } from './pages/user/wishlist/wishlist';
import { InfoPageComponent } from './pages/user/info/info';
import { authGuard } from './guard/auth-guard';
import { adminGuard } from './guard/admin-guard';
import { AdminLoginPageComponent } from './pages/admin/login/admin-login';
import { AdminShellComponent } from './pages/admin/shell/admin-shell';
import { AdminDashboardComponent } from './pages/admin/dashboard/admin-dashboard';
import { AdminProductsComponent } from './pages/admin/products/admin-products';
import { AdminOrdersComponent } from './pages/admin/orders/admin-orders';
import { AdminActivityLogComponent } from './pages/admin/activity-log/admin-activity-log';

export const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'shop', component: ShopPageComponent },
  { path: 'product/:slug', component: ProductDetailPageComponent },
  { path: 'cart', component: CartPageComponent },
  { path: 'checkout', component: CheckoutPageComponent },
  { path: 'login', component: LoginPageComponent },
  { path: 'forgot-password', component: ForgotPasswordPageComponent },
  { path: 'reset-password/:token', component: ResetPasswordPageComponent },
  { path: 'account', component: AccountPageComponent, canActivate: [authGuard] },
  { path: 'wishlist', component: WishlistPageComponent },
  { path: 'about', component: InfoPageComponent, data: { page: 'about' } },
  { path: 'contact', component: InfoPageComponent, data: { page: 'contact' } },
  { path: 'returns', component: InfoPageComponent, data: { page: 'returns' } },
  { path: 'admin/login', component: AdminLoginPageComponent },
  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', component: AdminDashboardComponent },
      { path: 'products', component: AdminProductsComponent },
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'activity-log', component: AdminActivityLogComponent },
    ],
  },
  { path: '404', component: NotFoundPageComponent },
  { path: '**', component: NotFoundPageComponent },
];
