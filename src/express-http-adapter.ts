import { DataSet, DataSetAdapter, IDataModel } from "@proxtractor/common";
import { HttpAdapter, PrxContainer, Router, RunTaskRequestOptions } from "@proxtractor/core";
import * as express from "express";
import * as http from "http";

export class ExpressHttpAdapter extends HttpAdapter {
    expressApplication: express.Express;

    constructor(container: PrxContainer) {
        super(container);
        this.expressApplication = express();
    }

    init(): void {
        this.httpServer = http.createServer(this.expressApplication);
        const router: Router = this.container.router;
        this.expressApplication.use(this.bindRouter(router))
    }

    bindRouter(router: Router): express.Router {
        const roote = express.Router();
        roote.get('', (req, res) => {
            return res.status(200).json(router.getMap());
        });
        for (let [path, taskContainer] of router.route.tasks) roote.use(`/${path}`, this.bindTaskRoute(router, path))
        for (let [path, child] of router.route.children) roote.use(`/${path}`, this.bindRouter(new Router(child, router)));

        return roote;
    }

    bindTaskRoute(router: Router, path: string): express.Router {
        const roote = express.Router();

        roote.get('', (req, res, next) => {
            return res.status(200).json(router.getTask(path));
        });

        roote.get('/workers', (req, res, next) => {
            return res.status(200).json([]);
        });

        roote.get('/data', (req, res, next) => {
            try {
                const dataSetAdapter: DataSetAdapter<DataSet> = router.getModule().get(DataSetAdapter)?.injector.resolve<DataSetAdapter<DataSet<IDataModel>>>()!;
                const task = router.getTask(path);

                dataSetAdapter.getDataset(task.dataSetName!).then(dataset => {
                    dataset?.get().then(data => {
                        return res.status(200).json(JSON.parse(data?.toString()!));
                    })
                }).catch(error => {
                    return res.status(500).json({ error: error.message });
                });
            } catch (error) {
                return res.status(500).json({ error: error.message });
            }

        });

        roote.post('', (req, res, next) => {
            return res.status(200).json();
        });

        roote.put('', (req, res, next) => {
            return res.status(200).json();
        });

        return roote;
    }

    private _validateTaskRunRequest(req: express.Request) {
        // TODO: Add validation logic here
        return true;
    }

    private _parseTaskRunRequest(req: express.Request): RunTaskRequestOptions {
        return {
            loglevel: req.body.loglevel || "verbose"
        };
    }

}