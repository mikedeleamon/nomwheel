import createIconSet from '@expo/vector-icons/createIconSet';
import type IoniconsSet from '@expo/vector-icons/Ionicons';
import glyphMap from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';

/**
 * Ionicons, using the copy of the font bundled into the app at build time (see the
 * `expo-font` plugin entry in app.json). Import icons from here, not from
 * `@expo/vector-icons/Ionicons`.
 *
 * Why: the stock icon set registers its font under the alias "ionicons", which never matches
 * the bundled font's real family name ("Ionicons"), so it always loads the font again at
 * runtime. On iOS that runtime load makes expo-font 58 swizzle `UIFont` from a background
 * queue while the main thread is laying out text, which corrupts the Objective-C method cache
 * and crashes the app on launch. Naming the set "Ionicons" makes `Font.isLoaded` find the
 * bundled font, so no runtime load (and no swizzle) happens.
 */
const Ionicons = createIconSet(
  glyphMap,
  'Ionicons',
  require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf'),
) as unknown as typeof IoniconsSet;

export default Ionicons;
