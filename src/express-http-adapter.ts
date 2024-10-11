import { DataSet, DataSetAdapter, IDataModel } from "@proxtractor/common";
import { HttpAdapter, PrxContainer, Router, RunTaskRequestOptions } from "@proxtractor/core";
import { isArray } from "class-validator";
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

    bindTaskWorkersRoute(router: Router, path: string): express.Router {
        const roote = express.Router();
        roote.get('', (req, res, next) => {
            return res.status(200).json(router.getTaskWorkers(path));
        });

        roote.post('', (req, res, next) => {
            router.runTask(path, req.body).then(worker => {
                return res.status(200).json(worker);
            }).catch(error => { return res.status(500).json({ error: error.message }); })
        });

        return roote;
    }

    bindTaskDataRoute(router: Router, path: string): express.Router {
        const roote = express.Router();
        roote.get('', (req, res, next) => {
            try {
                const dataSetAdapter: DataSetAdapter<DataSet> = router.getModule().get(DataSetAdapter)?.injector.resolve<DataSetAdapter<DataSet<IDataModel>>>()!;
                const task = router.getTask(path);

                dataSetAdapter.getDataset(task.dataSetName!).then(dataset => {
                    dataset?.get().then((data:Array<IDataModel>) => {
                        return res.status(200).json(Array.from(data, e => JSON.parse(e.toString())));
                    })
                }).catch(error => {
                    return res.status(500).json({ error: error.message });
                });
            } catch (error) {
                return res.status(500).json({ error: error.message });
            }

        });


        return roote;
    }

    bindTaskRoute(router: Router, path: string): express.Router {
        const roote = express.Router();

        roote.get('', (req, res, next) => {
            return res.status(200).json(router.getTask(path));
        });

        roote.use('/workers', this.bindTaskWorkersRoute(router, path));
        roote.use('/data', this.bindTaskDataRoute(router, path));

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