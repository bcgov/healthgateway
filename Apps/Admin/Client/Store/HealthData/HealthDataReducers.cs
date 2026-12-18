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
    using Fluxor;

    public static class HealthDataReducers
    {
        [ReducerMethod(typeof(HealthDataActions.ResetStateAction))]
        public static HealthDataState ReduceResetStateAction(HealthDataState state)
        {
            return state with
            {
                RefreshImagingCache = new(),
                RefreshLabsCache = new(),
                LookupBcCancerScreeningLetter = new(),
                CurrentLookupBcCancerScreeningLetterRequest = null,
                RemoveBcCancerScreeningLetter = new(),
                CurrentRemoveBcCancerScreeningLetterRequest = null,
            };
        }

        [ReducerMethod(typeof(HealthDataActions.RefreshImagingCacheAction))]
        public static HealthDataState ReduceRefreshImagingCacheAction(HealthDataState state)
        {
            return state with
            {
                RefreshImagingCache = state.RefreshImagingCache with
                {
                    IsLoading = true,
                },
            };
        }

        [ReducerMethod(typeof(HealthDataActions.RefreshImagingCacheSuccessAction))]
        public static HealthDataState ReduceRefreshImagingSuccessAction(HealthDataState state)
        {
            return state with
            {
                RefreshImagingCache = state.RefreshImagingCache with
                {
                    IsLoading = false,
                    Error = null,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceRefreshImagingCacheFailureAction(HealthDataState state, HealthDataActions.RefreshImagingCacheFailureAction action)
        {
            return state with
            {
                RefreshImagingCache = state.RefreshImagingCache with
                {
                    IsLoading = false,
                    Error = action.Error,
                },
            };
        }

        [ReducerMethod(typeof(HealthDataActions.RefreshLabsCacheAction))]
        public static HealthDataState ReduceRefreshLabsCacheAction(HealthDataState state)
        {
            return state with
            {
                RefreshLabsCache = state.RefreshLabsCache with
                {
                    IsLoading = true,
                },
            };
        }

        [ReducerMethod(typeof(HealthDataActions.RefreshLabsCacheSuccessAction))]
        public static HealthDataState ReduceRefreshLabsCacheSuccessAction(HealthDataState state)
        {
            return state with
            {
                RefreshLabsCache = state.RefreshLabsCache with
                {
                    IsLoading = false,
                    Error = null,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceRefreshLabsCacheFailureAction(HealthDataState state, HealthDataActions.RefreshLabsCacheFailureAction action)
        {
            return state with
            {
                RefreshLabsCache = state.RefreshLabsCache with
                {
                    IsLoading = false,
                    Error = action.Error,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceLookupBcCancerScreeningLetterAction(HealthDataState state, HealthDataActions.LookupBcCancerScreeningLetterAction action)
        {
            return state with
            {
                CurrentLookupBcCancerScreeningLetterRequest = new() { Phn = action.Phn, NoticeId = action.NoticeId },
                LookupBcCancerScreeningLetter = state.LookupBcCancerScreeningLetter with
                {
                    IsLoading = true,
                    Result = null,
                    Error = null,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceLookupBcCancerScreeningLetterSuccessAction(HealthDataState state, HealthDataActions.LookupBcCancerScreeningLetterSuccessAction action)
        {
            if (!IsCurrentLookup(state, action.Phn, action.NoticeId))
            {
                return state;
            }

            return state with
            {
                LookupBcCancerScreeningLetter = state.LookupBcCancerScreeningLetter with
                {
                    IsLoading = false,
                    Result = action.Data,
                    Error = null,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceLookupBcCancerScreeningLetterFailureAction(HealthDataState state, HealthDataActions.LookupBcCancerScreeningLetterFailureAction action)
        {
            if (!IsCurrentLookup(state, action.Phn, action.NoticeId))
            {
                return state;
            }

            return state with
            {
                LookupBcCancerScreeningLetter = state.LookupBcCancerScreeningLetter with
                {
                    IsLoading = false,
                    Result = null,
                    Error = action.Error,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceRemoveBcCancerScreeningLetterAction(HealthDataState state, HealthDataActions.RemoveBcCancerScreeningLetterAction action)
        {
            return state with
            {
                CurrentRemoveBcCancerScreeningLetterRequest = new() { Phn = action.Phn, NoticeId = action.NoticeId },
                RemoveBcCancerScreeningLetter = state.RemoveBcCancerScreeningLetter with
                {
                    IsLoading = true,
                    Error = null,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceRemoveBcCancerScreeningLetterSuccessAction(HealthDataState state, HealthDataActions.RemoveBcCancerScreeningLetterSuccessAction action)
        {
            if (!IsCurrentRemove(state, action.Phn, action.NoticeId))
            {
                return state;
            }

            return state with
            {
                RemoveBcCancerScreeningLetter = state.RemoveBcCancerScreeningLetter with
                {
                    IsLoading = false,
                    Error = null,
                },
            };
        }

        [ReducerMethod]
        public static HealthDataState ReduceRemoveBcCancerScreeningLetterFailureAction(HealthDataState state, HealthDataActions.RemoveBcCancerScreeningLetterFailureAction action)
        {
            if (!IsCurrentRemove(state, action.Phn, action.NoticeId))
            {
                return state;
            }

            return state with
            {
                RemoveBcCancerScreeningLetter = state.RemoveBcCancerScreeningLetter with
                {
                    IsLoading = false,
                    Error = action.Error,
                },
            };
        }

        private static bool IsCurrentLookup(HealthDataState state, string phn, string noticeId)
        {
            return state.CurrentLookupBcCancerScreeningLetterRequest is { } current && current.Phn == phn && current.NoticeId == noticeId;
        }

        private static bool IsCurrentRemove(HealthDataState state, string phn, string noticeId)
        {
            return state.CurrentRemoveBcCancerScreeningLetterRequest is { } current && current.Phn == phn && current.NoticeId == noticeId;
        }
    }
}
