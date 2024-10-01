import { PrxApplication, PrxApplicationFactory } from "@proxtractor/core";
import { ExpressHttpAdapter } from "./express-http-adapter";
import { ExpressApplicationOptions } from "./interfaces";

class ExpressPlatformFactory extends PrxApplicationFactory {
    bootstrap(module: any, options?: ExpressApplicationOptions): Promise<PrxApplication> {
        return new Promise<PrxApplication>(async (resolve, reject) => {
            await this.initialize(module, options).then(container => {
                const application = PrxApplication.createInstance(container, options);
                const expressHttpAdapter: ExpressHttpAdapter = new ExpressHttpAdapter(container);
                expressHttpAdapter.init();
                expressHttpAdapter.listen(options?.port || 9200, () => {
                    this.logger.log(`Proxtractor API server listening on ${options?.port || 9200}`)
                })
                resolve(application);
            }).catch(reject);
        });
    }
}

export const PrxExpressPlatform = new ExpressPlatformFactory();