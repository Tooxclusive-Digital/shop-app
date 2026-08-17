import { Drawer } from "expo-router/drawer";
import { DrawerContent } from "@/features/drawer/ui/drawer-content";

export default function DrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: "slide",
        drawerStyle: {
          borderRadius: 0,
          borderTopLeftRadius: 0,
          borderBottomLeftRadius: 0,
          borderTopRightRadius: 0,
          borderBottomRightRadius: 0,
        },
      }}
    >
      <Drawer.Screen
        name="(tabs)"
        options={{ drawerItemStyle: { display: "none" } }}
      />
    </Drawer>
  );
}
