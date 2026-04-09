import { Route, Switch } from "wouter";
import { Layout } from "@/components/layout";
import Admin from "@/pages/Admin";
import Home from "@/pages/Home";
import ItemDetail from "@/pages/ItemDetail";

export default function App() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/item/:id" component={ItemDetail} />
        <Route path="/admin" component={Admin} />
        <Route component={Home} />
      </Switch>
    </Layout>
  );
}
