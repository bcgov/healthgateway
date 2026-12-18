//-------------------------------------------------------------------------
// Copyright © 2019 Province of British Columbia
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//-------------------------------------------------------------------------
namespace HealthGateway.Admin.Client.Store.HealthData
{
    using System;
    using System.Net.Http;
    using System.Threading.Tasks;
    using Fluxor;
    using HealthGateway.Admin.Client.Api;
    using HealthGateway.Admin.Client.Utils;
    using HealthGateway.Admin.Common.Constants;
    using HealthGateway.Admin.Common.Models;
    using Microsoft.Extensions.Logging;
    using Refit;

    public class HealthDataEffects(ILogger<HealthDataEffects> logger, ISupportApi supportApi)
    {
        [EffectMethod]
        public async Task HandleRefreshImagingCacheAction(HealthDataActions.RefreshImagingCacheAction action, IDispatcher dispatcher)
        {
            logger.LogInformation("Request to refresh imaging cache");
            try
            {
                HealthDataStatusRequest request = new()
                {
                    Phn = action.Phn,
                    System = SystemSource.DiagnosticImaging,
                };

                await supportApi.ScheduleHealthDataRefreshAsync(request);
                dispatcher.Dispatch(new HealthDataActions.RefreshImagingCacheSuccessAction());
            }
            catch (Exception e) when (e is ApiException or HttpRequestException)
            {
                logger.LogError(e, "Error requesting to refresh imaging cache: {Message}", e.Message);
                RequestError error = StoreUtility.FormatRequestError(e);
                dispatcher.Dispatch(new HealthDataActions.RefreshImagingCacheFailureAction { Error = error });
            }
        }

        [EffectMethod]
        public async Task HandleRefreshLabsCacheAction(HealthDataActions.RefreshLabsCacheAction action, IDispatcher dispatcher)
        {
            logger.LogInformation("Request to refresh labs cache");
            try
            {
                HealthDataStatusRequest request = new()
                {
                    Phn = action.Phn,
                    System = SystemSource.Laboratory,
                };

                await supportApi.ScheduleHealthDataRefreshAsync(request);
                dispatcher.Dispatch(new HealthDataActions.RefreshLabsCacheSuccessAction());
            }
            catch (Exception e) when (e is ApiException or HttpRequestException)
            {
                logger.LogError(e, "Error requesting to refresh labs cache: {Message}", e.Message);
                RequestError error = StoreUtility.FormatRequestError(e);
                dispatcher.Dispatch(new HealthDataActions.RefreshLabsCacheFailureAction { Error = error });
            }
        }

        [EffectMethod]
        public async Task HandleLookupBcCancerScreeningLetterAction(HealthDataActions.LookupBcCancerScreeningLetterAction action, IDispatcher dispatcher)
        {
            logger.LogInformation("Request to look up BC Cancer screening letter");
            try
            {
                BcCancerScreeningLetterRequest request = new()
                {
                    Phn = action.Phn,
                    NoticeId = action.NoticeId,
                };

                bool found = await supportApi.LookupBcCancerScreeningLetterAsync(request);
                dispatcher.Dispatch(new HealthDataActions.LookupBcCancerScreeningLetterSuccessAction { Phn = action.Phn, NoticeId = action.NoticeId, Data = found });
            }
            catch (Exception e) when (e is ApiException or HttpRequestException)
            {
                logger.LogError(e, "Error looking up BC Cancer screening letter: {Message}", e.Message);
                RequestError error = StoreUtility.FormatRequestError(e);
                dispatcher.Dispatch(new HealthDataActions.LookupBcCancerScreeningLetterFailureAction { Phn = action.Phn, NoticeId = action.NoticeId, Error = error });
            }
        }

        [EffectMethod]
        public async Task HandleRemoveBcCancerScreeningLetterAction(HealthDataActions.RemoveBcCancerScreeningLetterAction action, IDispatcher dispatcher)
        {
            logger.LogInformation("Request to remove BC Cancer screening letter");
            try
            {
                BcCancerScreeningLetterRequest request = new()
                {
                    Phn = action.Phn,
                    NoticeId = action.NoticeId,
                };

                await supportApi.RemoveBcCancerScreeningLetterAsync(request);
                dispatcher.Dispatch(new HealthDataActions.RemoveBcCancerScreeningLetterSuccessAction { Phn = action.Phn, NoticeId = action.NoticeId });
            }
            catch (Exception e) when (e is ApiException or HttpRequestException)
            {
                logger.LogError(e, "Error removing BC Cancer screening letter: {Message}", e.Message);
                RequestError error = StoreUtility.FormatRequestError(e);
                dispatcher.Dispatch(new HealthDataActions.RemoveBcCancerScreeningLetterFailureAction { Phn = action.Phn, NoticeId = action.NoticeId, Error = error });
            }
        }
    }
}
