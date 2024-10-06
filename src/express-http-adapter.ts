import { PrxContainer, HttpAdapter, Route } from "@proxtractor/core";
import * as express from "express";
import *as http from "http";

export class ExpressHttpAdapter extends HttpAdapter {
    expressApplication: express.Express;

    constructor(container: PrxContainer) {
        super(container);
        this.expressApplication = express();
    }

    init(): void {
        this.httpServer = http.createServer(this.expressApplication);
        const route: Route = this.container.router;
        //this.expressApplication.use('/api/tasks', this.bindRouter(router));
        const root = express.Router()
        root.get('/', (req, res) => {
            try {
                return res.status(200).json(route.getMap())
            } catch (err) {
                return res.status(500).json(err)
            };
        });
        this.expressApplication.use('/', root);
    }

    bindRouter(router: Route): express.Router {
        const roote = express.Router();

        for (let [path, taskRequest] of router.tasks) {
            roote.get(path, (req, res, next) => {
                taskRequest
            })
        }

        for (let [path, child] of router.children) {
            roote.use(path, this.bindRouter(child));
        }

        return roote;
    }
}