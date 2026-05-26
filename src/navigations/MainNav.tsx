import { createStackNavigator } from '@react-navigation/stack';
import { ROUTES } from '../utils';

import Home from '../screens/HomeScreen';
import Profile from '../screens/ProfileScreen';
import Orders from '../screens/OrdersScreen';
import Products from '../screens/ProductsScreen';
import Settings from '../screens/SettingsScreen';
import CrashTest from '../screens/CrashTestScreen';
import Categories from '../screens/CategoriesScreen';
import Search from '../screens/SearchScreen';
import Cart from '../screens/CartScreen';
import Checkout from '../screens/CheckoutScreen';
import Wishlist from '../screens/WishlistScreen';
import ProductDetail from '../screens/ProductDetailScreen';
import OrderSuccess from '../screens/OrderSuccessScreen';

const Stack = createStackNavigator();

const MainNavigation = () => {
  return (
    <Stack.Navigator initialRouteName={ROUTES.HOME} screenOptions={{ headerShown: false }}>
      <Stack.Screen name={ROUTES.HOME} component={Home} />
      <Stack.Screen name={ROUTES.PROFILE} component={Profile} />
      <Stack.Screen name={ROUTES.ORDERS} component={Orders} />
      <Stack.Screen name={ROUTES.PRODUCTS} component={Products} />
      <Stack.Screen name={ROUTES.CATEGORIES} component={Categories} />
      <Stack.Screen name={ROUTES.SEARCH} component={Search} />
      <Stack.Screen name={ROUTES.CART} component={Cart} />
      <Stack.Screen name={ROUTES.CHECKOUT} component={Checkout} />
      <Stack.Screen name={ROUTES.WISHLIST} component={Wishlist} />
      <Stack.Screen name={ROUTES.PRODUCT_DETAIL} component={ProductDetail} />
      <Stack.Screen name={ROUTES.ORDER_SUCCESS} component={OrderSuccess} />
      <Stack.Screen name={ROUTES.USERS} component={Profile} />
      <Stack.Screen name={ROUTES.SETTINGS} component={Settings} />
      <Stack.Screen name={ROUTES.CRASH_TEST} component={CrashTest} />
    </Stack.Navigator>
  );
};

export default MainNavigation;