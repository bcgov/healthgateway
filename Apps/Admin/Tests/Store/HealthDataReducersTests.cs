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
namespace HealthGateway.Admin.Tests.Store
{
    using HealthGateway.Admin.Client.Store;
    using HealthGateway.Admin.Client.Store.HealthData;
    using Xunit;

    /// <summary>
    /// Unit tests for the BC Cancer screening letter reducers in <see cref="HealthDataReducers"/>.
    /// </summary>
    public class HealthDataReducersTests
    {
        private const string Phn = "9735361219";
        private const string OtherPhn = "9219735361";
        private const string NoticeId = "F103D650-5B69-3D0F-15F7-9DCD110A3456";
        private const string OtherNoticeId = "A7F3C9E2-1B4D-48F6-A2E5-D8C031B79F64";

        private static readonly RequestError Error = new() { Message = "Error" };

        /// <summary>
        /// Lookup completion for the current lookup is applied.
        /// </summary>
        [Fact]
        public void ShouldApplyLookupSuccessForCurrentRequest()
        {
            // Arrange
            HealthDataState state = StartLookup(new(), Phn, NoticeId);

            // Act
            HealthDataState actual = HealthDataReducers.ReduceLookupBcCancerScreeningLetterSuccessAction(
                state,
                new() { Phn = Phn, NoticeId = NoticeId, Data = true });

            // Assert
            Assert.False(actual.LookupBcCancerScreeningLetter.IsLoading);
            Assert.True(actual.LookupBcCancerScreeningLetter.Result);
        }

        /// <summary>
        /// Lookup completions that are not for the current lookup are ignored.
        /// </summary>
        /// <param name="phn">The PHN of the completed lookup.</param>
        /// <param name="noticeId">The notice ID of the completed lookup.</param>
        [Theory]
        [InlineData(OtherPhn, NoticeId)]
        [InlineData(Phn, OtherNoticeId)]
        public void ShouldIgnoreLookupSuccessForStaleRequest(string phn, string noticeId)
        {
            // Arrange
            HealthDataState state = StartLookup(new(), Phn, NoticeId);

            // Act
            HealthDataState actual = HealthDataReducers.ReduceLookupBcCancerScreeningLetterSuccessAction(
                state,
                new() { Phn = phn, NoticeId = noticeId, Data = true });

            // Assert
            Assert.Equal(state, actual);
        }

        /// <summary>
        /// Lookup completions that arrive after the state was reset are ignored.
        /// </summary>
        [Fact]
        public void ShouldIgnoreLookupCompletionsAfterReset()
        {
            // Arrange
            HealthDataState state = HealthDataReducers.ReduceResetStateAction(StartLookup(new(), Phn, NoticeId));

            // Act
            HealthDataState successState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterSuccessAction(
                state,
                new() { Phn = Phn, NoticeId = NoticeId, Data = true });
            HealthDataState failureState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterFailureAction(
                state,
                new() { Phn = Phn, NoticeId = NoticeId, Error = Error });

            // Assert
            Assert.Equal(state, successState);
            Assert.Equal(state, failureState);
        }

        /// <summary>
        /// Lookup failure for the current lookup is applied and for a stale lookup is ignored.
        /// </summary>
        [Fact]
        public void ShouldApplyLookupFailureOnlyForCurrentRequest()
        {
            // Arrange
            HealthDataState state = StartLookup(new(), Phn, NoticeId);

            // Act
            HealthDataState staleState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterFailureAction(
                state,
                new() { Phn = OtherPhn, NoticeId = NoticeId, Error = Error });
            HealthDataState currentState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterFailureAction(
                state,
                new() { Phn = Phn, NoticeId = NoticeId, Error = Error });

            // Assert
            Assert.Equal(state, staleState);
            Assert.False(currentState.LookupBcCancerScreeningLetter.IsLoading);
            Assert.Null(currentState.LookupBcCancerScreeningLetter.Result);
            Assert.Equal(Error, currentState.LookupBcCancerScreeningLetter.Error);
        }

        /// <summary>
        /// Removal success for the current removal is applied and for a stale removal is ignored.
        /// </summary>
        [Fact]
        public void ShouldApplyRemoveSuccessOnlyForCurrentRequest()
        {
            // Arrange
            HealthDataState state = StartRemove(new(), Phn, NoticeId);

            // Act
            HealthDataState staleState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterSuccessAction(
                state,
                new() { Phn = Phn, NoticeId = OtherNoticeId });
            HealthDataState currentState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterSuccessAction(
                state,
                new() { Phn = Phn, NoticeId = NoticeId });

            // Assert
            Assert.Equal(state, staleState);
            Assert.True(staleState.RemoveBcCancerScreeningLetter.IsLoading);
            Assert.False(currentState.RemoveBcCancerScreeningLetter.IsLoading);
        }

        /// <summary>
        /// Removal failure for the current removal is applied and for a stale removal is ignored.
        /// </summary>
        [Fact]
        public void ShouldApplyRemoveFailureOnlyForCurrentRequest()
        {
            // Arrange
            HealthDataState state = StartRemove(new(), Phn, NoticeId);

            // Act
            HealthDataState staleState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterFailureAction(
                state,
                new() { Phn = OtherPhn, NoticeId = NoticeId, Error = Error });
            HealthDataState currentState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterFailureAction(
                state,
                new() { Phn = Phn, NoticeId = NoticeId, Error = Error });

            // Assert
            Assert.Equal(state, staleState);
            Assert.False(currentState.RemoveBcCancerScreeningLetter.IsLoading);
            Assert.Equal(Error, currentState.RemoveBcCancerScreeningLetter.Error);
        }

        private static HealthDataState StartLookup(HealthDataState state, string phn, string noticeId)
        {
            return HealthDataReducers.ReduceLookupBcCancerScreeningLetterAction(state, new() { Phn = phn, NoticeId = noticeId });
        }

        private static HealthDataState StartRemove(HealthDataState state, string phn, string noticeId)
        {
            return HealthDataReducers.ReduceRemoveBcCancerScreeningLetterAction(state, new() { Phn = phn, NoticeId = noticeId });
        }
    }
}
