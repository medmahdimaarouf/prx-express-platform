import { PrxContainer, HttpAdapter, Router } from "@proxtractor/core";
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
        const router: Router = this.container.router;
        //this.expressApplication.use('/api/tasks', this.bindRouter(router));
        this.expressApplication.use('/api/route-map', (req, res) => {
            return res.status(200).json(this.buildRouteMap(router))
        });
    }

    bindRouter(router: Router): express.Router {
        const roote = express.Router();

        for (let [path, taskRequest] of router.requests) {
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